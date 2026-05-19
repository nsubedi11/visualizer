import io
import math
import sys
import lmdb
import numpy as np
from moments_labels import primary_lbl_name_to_idx

def tIoU(t1, t2):
    if t1[0] >= t2[1] or t1[1] <= t2[0]:
        return 0.0
    intersection = min(t1[1], t2[1]) - max(t1[0], t2[0])
    union = max(t1[1], t2[1]) - min(t1[0], t2[0])
    return intersection / union

def process_nlq_gt(ground_truth, key="language_queries"):
    gt_dict = {}

    anno_key = key

    for video_datum in ground_truth["videos"]:
        for clip_datum in video_datum["clips"]:
            clip_uid = clip_datum["clip_uid"]
            if key == "language_queries":
                clip_duration = clip_datum["clip_end_sec"] - clip_datum["clip_start_sec"]  # Calculate clip duration
            else:
                clip_duration = clip_datum["video_end_sec"] - clip_datum["video_start_sec"]
            for ann_datum in clip_datum["annotations"]:
                for anno in ann_datum[anno_key]:
                    gt_anno = anno.copy()
                    gt_data_key = anno["annotation_uid"]
                    if key == "goalstep_nlq":
                        gt_anno["clip_span"] = [gt_anno["clip_start"], gt_anno["clip_end"]]
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    elif key == "hd_epic_queries":
                        gt_anno["clip_span"] = [gt_anno["clip_start"], gt_anno["clip_end"]]
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    else:
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    gt_anno["clip_uid"] = clip_uid
                    gt_anno["duration"] = clip_duration
                    gt_anno["labels"] = [0]
                    gt_dict[gt_data_key] = gt_anno
    return gt_dict

def process_nlq_feedback_gt(ground_truth, key="nlq_feedbacks"):
    gt_dict = {}
    for video_datum in ground_truth["videos"]:
        for clip_datum in video_datum["clips"]:
            clip_uid = clip_datum["clip_uid"]
            clip_duration = clip_datum["video_end_sec"] - clip_datum["video_start_sec"]
            for ann_datum in clip_datum["annotations"]:
                for anno in ann_datum.get(key, []):
                    gt_anno = anno.copy()
                    gt_data_key = anno["annotation_uid"]
                    gt_anno["clip_uid"] = clip_uid
                    gt_anno["duration"] = clip_duration
                    gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    gt_anno["labels"] = [0]
                    gt_dict[gt_data_key] = gt_anno
    return gt_dict

def process_moments_gt(ground_truth):
    gt_dict = {}

    for video_datum in ground_truth["videos"]:
        for clip_datum in video_datum["clips"]:
            clip_uid = clip_datum["clip_uid"]
            clip_duration = clip_datum["clip_end_sec"] - clip_datum["clip_start_sec"]
            gt_data_key = clip_uid
            gt_anno = {
                "clip_uid": clip_uid,
                "duration": clip_duration,
                "gt_spans": [],
                "labels": []
            }
            for ann in clip_datum["annotations"]:
                for label_data in ann.get("labels", []):
                    if label_data["primary"]:
                        gt_anno["gt_spans"].append([label_data["start_time"], label_data["end_time"]])
                        gt_anno["labels"].append(primary_lbl_name_to_idx[label_data["label"].strip('"')])
            gt_dict[gt_data_key] = gt_anno
    return gt_dict

def _gaussian_blur(x, k=15, sigma=3):
    # generate 1D Gaussian kernel
    half = k // 2
    t = np.arange(-half, half + 1)
    kernel = np.exp(-(t**2) / (2 * sigma**2))
    kernel /= kernel.sum()
    return np.convolve(x, kernel, mode='same')
env = lmdb.open("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/features/offline_lmdb/search_domain", readonly=True, lock=False, readahead=False, meminit=False)
txn = env.begin()

def _get_saliency_label_by_qid(narr_id, clip_extent, pred_timestamp):
    if "feedback_earlier" in narr_id:
        temporal_scores = np.ones(clip_extent[1]-clip_extent[0])
        temporal_scores[pred_timestamp[0]:] = 0.0
        return None, None, temporal_scores
    if "feedback_later" in narr_id:
        temporal_scores = np.ones(clip_extent[1]-clip_extent[0])
        temporal_scores[:pred_timestamp[1]] = 0.0
        return None, None, temporal_scores
    dump = txn.get(narr_id.encode())
    with io.BytesIO(dump) as reader:
        try:
            q_dump = np.load(reader, allow_pickle=True)
        except Exception as e:
            print(e)
            print("Cant load narr_id: ", repr(narr_id))
            exit(1)
        contains_scores = q_dump['contains_scores']
        not_contains_scores = q_dump['not_contains_scores']
        temporal_scores = q_dump['temporal_scores']
    
    if contains_scores.ndim == 0:
        contains_scores = None
    if not_contains_scores.ndim == 0:
        not_contains_scores = None
    if temporal_scores.ndim == 0:
        temporal_scores = None
    
    if all([x is None for x in [contains_scores, not_contains_scores, temporal_scores]]):
        print("At least one of contains_scores, not_contains_scores, temporal_scores should not be None for narr_id: ", narr_id)
        return np.ones(clip_extent[1]-clip_extent[0], dtype=np.float32)
    
    if contains_scores is not None:
        contains_scores = contains_scores[clip_extent[0]:clip_extent[1]]
        contains_scores = _gaussian_blur(contains_scores, k=15, sigma=5)
        if contains_scores.max() > contains_scores.min():
            contains_scores = (contains_scores - contains_scores.min()) / (contains_scores.max() - contains_scores.min())
        length = len(contains_scores)
    if not_contains_scores is not None:
        not_contains_scores = not_contains_scores[clip_extent[0]:clip_extent[1]]
        not_contains_scores = _gaussian_blur(not_contains_scores, k=15, sigma=5)
        if not_contains_scores.max() > not_contains_scores.min():
            not_contains_scores = (not_contains_scores - not_contains_scores.min()) / (not_contains_scores.max() - not_contains_scores.min())
        not_contains_scores = 1 - not_contains_scores  # invert
        length = len(not_contains_scores)
    if temporal_scores is not None:
        temporal_scores = temporal_scores[clip_extent[0]:clip_extent[1]]
        length = len(temporal_scores)

    assert length is not None, "At least one of contains_scores, not_contains_scores, temporal_scores should not be None"
    
    return contains_scores, not_contains_scores, temporal_scores
    

def merge_gt_pred(gt_dict, pred_json, max_pred_per_label=5, task_type="nlq", ref_pred_json=None):
    uid_to_pred = {}
    if ref_pred_json is not None:
        for ref_datum in ref_pred_json["results"]:
            gt_data_key = ref_datum["annotation_uid"]
            preds = np.array([x[:2] for x in ref_datum["predicted_times"]])[:5]
            scores = np.array([x[2] for x in ref_datum["predicted_times"]])[:5]
            uid_to_pred[gt_data_key] = {
                "preds": preds.tolist(),
                "scores": scores.tolist()
            }
                # calculate label wise reference
    print(pred_json["results"][0].keys(), file=sys.stderr)
    for pred_datum in pred_json["results"]:
        gt_data_key = pred_datum["annotation_uid"]
        if gt_data_key in gt_dict:
            gt_dict[gt_data_key]["pred_by_label"] = {}
            # calculate label wise prediction
            gt_spans = np.array(gt_dict[gt_data_key]["gt_spans"])
            gt_labels = np.array(gt_dict[gt_data_key]["labels"])
            pred_labels = np.array(pred_datum.get("labels", []))
            if "predicted_times" not in pred_datum:
                preds = np.array([])
                scores = np.array([])
            else:
                preds = np.array([x[:2] for x in pred_datum["predicted_times"]])
                scores = np.array([x[2] for x in pred_datum["predicted_times"]])
            if "saliency_labels" in pred_datum:
                saliency_labels = np.array(pred_datum["saliency_labels"])
                saliency_labels = saliency_labels.flatten().tolist()
                pred_saliency = np.array(pred_datum["pred_saliency"])
                pred_saliency = pred_saliency.flatten().tolist()[:len(saliency_labels)]
                # pred_temporal_scores = np.array(pred_datum["pred_temporal_scores"])
                # pred_temporal_scores = pred_temporal_scores.flatten().tolist()[:len(saliency_labels)]
                # pred_contains_scores = np.array(pred_datum["pred_contains_scores"])
                # pred_contains_scores = pred_contains_scores.flatten().tolist()[:len(saliency_labels)]
                # pred_not_contains_scores = np.array(pred_datum["pred_not_contains_scores"])
                # pred_not_contains_scores = pred_not_contains_scores.flatten().tolist()[:len(saliency_labels)]
                # gt_dict[gt_data_key]["pred_temporal_scores"] = pred_temporal_scores
                # gt_dict[gt_data_key]["pred_contains_scores"] = pred_contains_scores
                # gt_dict[gt_data_key]["pred_not_contains_scores"] = pred_not_contains_scores
                pred_timestamp = np.array(pred_datum["pred_timestamp"])
                vlen = round(pred_datum["vlen"] * 30/16)
                if task_type in ["nlq_feedback"]:
                    contains_scores, not_contains_scores, temporal_scores = _get_saliency_label_by_qid(gt_data_key, (0, int(gt_dict[gt_data_key]["duration"]*30/16)), [int(pred_timestamp[0]*30/16), int(pred_timestamp[-1]*30/16)])
                    gt_dict[gt_data_key]["contains_scores"] = contains_scores.tolist() if contains_scores is not None else None
                    gt_dict[gt_data_key]["not_contains_scores"] = not_contains_scores.tolist() if not_contains_scores is not None else None
                    gt_dict[gt_data_key]["temporal_scores"] = temporal_scores.tolist() if temporal_scores is not None else None


                # print(len(pred_saliency), len(pred_timestamp), len(saliency_labels), vlen)
                gt_dict[gt_data_key]["saliency_labels"] = saliency_labels
                gt_dict[gt_data_key]["pred_saliency"] = pred_saliency
                # cutoff at diff threshold [0.2, 0.5, 0.7]
                if len(pred_saliency) > 0:
                    gt_dict[gt_data_key]["pred_saliency_0.2"] = [1 if x >= 0.2 else 0 for x in pred_saliency]
                    gt_dict[gt_data_key]["pred_saliency_0.5"] = [1 if x >= 0.5 else 0 for x in pred_saliency]
                    gt_dict[gt_data_key]["pred_saliency_0.7"] = [1 if x >= 0.7 else 0 for x in pred_saliency]
                gt_dict[gt_data_key]["pred_timestamp"] = pred_timestamp.tolist()
            for lbl in np.unique(pred_labels):
                lbl = int(lbl)
                gt_lbl_idx = np.where(gt_labels == lbl)[0]
                gt_lbl_spans = gt_spans[gt_lbl_idx]
                lbl_idx = np.where(pred_labels == lbl)[0]
                lbl_preds = preds[lbl_idx]
                lbl_scores = scores[lbl_idx]
                overlaps = np.zeros(len(lbl_preds))
                # sort by score descending
                sort_idx = np.argsort(lbl_scores)[::-1]
                lbl_preds = lbl_preds[sort_idx]
                lbl_scores = lbl_scores[sort_idx]
                # keep only top k predictions
                lbl_preds = lbl_preds[:max_pred_per_label]
                lbl_scores = lbl_scores[:max_pred_per_label]
                overlaps = np.zeros(len(lbl_preds))
                for i, pred in enumerate(lbl_preds):
                    for gt_span in gt_lbl_spans:
                        overlaps[i] = max(overlaps[i], tIoU(pred, gt_span))
                gt_dict[gt_data_key]["pred_by_label"][lbl] = {
                    "gt_spans": gt_lbl_spans.tolist(),
                    "preds": lbl_preds.tolist(),
                    "scores": lbl_scores.tolist(),
                    "overlaps": overlaps.tolist()
                }
            if task_type == "moments":
                for i in [x for x in range(110) if x not in gt_dict[gt_data_key]["pred_by_label"]]:
                    gt_dict[gt_data_key]["pred_by_label"][i] = {
                        "gt_spans": [],
                        "preds": [],
                        "scores": [],
                        "overlaps": []
                    }
            # calculate overall prediction
            gt_dict[gt_data_key]["preds"] = sum([x["preds"] for x in gt_dict[gt_data_key]["pred_by_label"].values()], [])
            gt_dict[gt_data_key]["pred_labels"] = sum([[k]*len(v["preds"]) for k, v in gt_dict[gt_data_key]["pred_by_label"].items()], [])
            gt_dict[gt_data_key]["scores"] = sum([x["scores"] for x in gt_dict[gt_data_key]["pred_by_label"].values()], [])
            gt_dict[gt_data_key]["overlaps"] = sum([x["overlaps"] for x in gt_dict[gt_data_key]["pred_by_label"].values()], [])
            if len(gt_dict[gt_data_key]["overlaps"]) > 0:
                gt_dict[gt_data_key]["max_overlap"] = float(max(gt_dict[gt_data_key]["overlaps"]))
            else:
                gt_dict[gt_data_key]["max_overlap"] = 0.0
            gt_dict[gt_data_key]["annotation_uid"] = gt_data_key
            if ref_pred_json is not None:
                if task_type == "nlq_feedback":
                    ref_key = gt_data_key.split("__")[1]
                elif task_type == "goalstep_nlq_feedback":
                    ref_key = gt_data_key.split("__")[1]
                elif task_type == "hd_epic_nlq_feedback":
                    ref_key = gt_data_key.split("__")[1]
                else:
                    raise ValueError(f"Invalid task type {task_type} for reference predictions")
                if ref_key not in uid_to_pred:
                    print(f"Warning: Reference prediction UID {ref_key} not found in reference predictions", file=sys.stderr)
                    uid_to_pred[ref_key] = {"preds": [], "scores": []}
                gt_dict[gt_data_key]["ref_preds"] = uid_to_pred[ref_key]["preds"]
                gt_dict[gt_data_key]["ref_scores"] = uid_to_pred[ref_key]["scores"]

            # sort by scores
            sort_idx = np.argsort(gt_dict[gt_data_key]["scores"])[::-1]
            gt_dict[gt_data_key]["preds"] = [gt_dict[gt_data_key]["preds"][i] for i in sort_idx]
            gt_dict[gt_data_key]["pred_labels"] = [gt_dict[gt_data_key]["pred_labels"][i] for i in sort_idx]
            gt_dict[gt_data_key]["scores"] = [gt_dict[gt_data_key]["scores"][i] for i in sort_idx]
            gt_dict[gt_data_key]["overlaps"] = [gt_dict[gt_data_key]["overlaps"][i] for i in sort_idx]
        else:
            print(f"Warning: Annotation UID {gt_data_key} not found in ground truth keys", file=sys.stderr)
            # raise ValueError(f"Annotation UID {gt_data_key} not found in ground truth")
    #add missing keys
    # for key in gt_dict:
    #     if "pred_by_label" not in gt_dict[key]:
    #         gt_dict[key]["pred_by_label"] = {}
    #         gt_dict[key]["preds"] = []
    #         gt_dict[key]["pred_labels"] = []
    #         gt_dict[key]["scores"] = []
    #         gt_dict[key]["overlaps"] = []
    #         gt_dict[key]["max_overlap"] = -1
    #         gt_dict[key]["annotation_uid"] = key
    # remove missing keys
    gt_dict = {k: v for k, v in gt_dict.items() if ("pred_by_label" in v and v["pred_by_label"]) or ("pred_saliency" in v)}
    #Filter examples where top 1 pred from reference has 0 tIoU but top 1 pred from current pred has >0 tIoU
    # if ref_pred_json is not None:
    #     filtered_gt_dict = {}
    #     for k, v in gt_dict.items():
    #         if "ref_preds" in v and v["ref_preds"]:
    #             ref_top_pred = v["ref_preds"][0]
    #             ref_tiou = 0.0
    #             for gt_span in v["gt_spans"]:
    #                 ref_tiou = max(ref_tiou, tIoU(ref_top_pred, gt_span))
    #             curr_top_pred = v["preds"][0] if v["preds"] else None
    #             curr_tiou = 0.0
    #             if curr_top_pred is not None:
    #                 for gt_span in v["gt_spans"]:
    #                     curr_tiou = max(curr_tiou, tIoU(curr_top_pred, gt_span))
    #             if (ref_tiou == 0.0 and curr_tiou > 0.0):
    #                 filtered_gt_dict[k] = v
    #     gt_dict = filtered_gt_dict
    #     print(f"After filtering based on reference predictions, {len(gt_dict)} examples remain", file=sys.stderr)
    # return as list sorted by max overlap
    return sorted(gt_dict.values(), key=lambda x: x["max_overlap"])


if __name__ == "__main__":
    with open("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/hd_epic_feedback_val.json", "r") as f:
        import json
        ground_truth = json.load(f)
    gt_dict = process_nlq_feedback_gt(ground_truth, key="hd_epic_nlq_feedbacks")
    pred_pickle = "/scratch/general/vast/u1472648/7552381/results/pred_mnaq_finetune/89748/hd_epic_nlq_feedback_val_pred.pkl"
    ref_pred_pickle = "/scratch/general/vast/u1472648/7552381/results/pred_mnaq_finetune/89748/hd_epic_nlq_val_pred.pkl"
    import pickle
    with open(pred_pickle, "rb") as f:
        pred_json = pickle.load(f)
    with open(ref_pred_pickle, "rb") as f:
        ref_pred_json = pickle.load(f)
    merged = merge_gt_pred(gt_dict, pred_json, ref_pred_json=ref_pred_json, task_type="nlq_feedback")

    # filter 
    ann_id_set = set([
    "c664f078-9b34-4a58-b949-180ac4bc0980__e49ff3f1-0b57-490b-960d-51a7ccb6871e_0__d60e5a99-9747-4ba3-8bdc-faef937d4cbc_1__1",
    "f562f1ab-0091-45a0-9e66-4de21d820675__283b3978-bd16-46a0-a3f0-4dd836066b17_1__283b3978-bd16-46a0-a3f0-4dd836066b17_2__0",
    "grp-304735ba-6bf5-4d39-bcb5-0dabddb11d68__grp-304735ba-6bf5-4d39-bcb5-0dabddb11d68_0.0419921875_1377.2753255208331_goalstep-nlq_290__grp-304735ba-6bf5-4d39-bcb5-0dabddb11d68_0.0419921875_1377.2753255208331_goalstep-nlq_308__1",
    "P06-20240510-090328__P06-20240510-090328_0_2016.5_hd-epic_756__P06-20240510-090328_0_2016.5_hd-epic_388__0",
    "1d122be0-830e-42ca-a6a4-b8ae67b0e3bc__170019fa-e9e9-48f4-a93c-f561ce5f5114_5__170019fa-e9e9-48f4-a93c-f561ce5f5114_0__1",
    "6dc84153-ab59-42c1-a091-7bca4d9cd542__1fa2f6c5-2f09-4e95-8ca4-845dc87becb1_2__random_5__0",
    "e9becd62-c5ea-4104-9d81-781a78bb7dbe__5018d4f6-0f3c-4fac-be17-b6d79b938157_4__5018d4f6-0f3c-4fac-be17-b6d79b938157_4_pred-span__0",
    "53c86be4-190d-4410-8750-179a7edc70b3__f52e21c1-e254-468a-aab2-e8e59dc39dd8_10__f52e21c1-e254-468a-aab2-e8e59dc39dd8_10_pred-span__1"
    ])

    filtered = [x for x in merged if x["annotation_uid"] in ann_id_set]
    # make dict
    filtered_dict = {}
    for item in filtered:
        print(item.keys())
        gt_span = item["gt_spans"][0]
        final_pred = item["preds"][0]
        initial_pred = item["pred_exact_time"]
        other_model_pred = item["ref_preds"][0]
        clip_start = item.get("clip_start", 0.0)
        filtered_dict[item["annotation_uid"]] = {
            "clip_uid": item["clip_uid"],
            "gt_span": [gt_span[0]+clip_start, gt_span[1]+clip_start],
            "final_pred": [final_pred[0]+clip_start, final_pred[1]+clip_start],
            "initial_pred": [initial_pred[0]+clip_start, initial_pred[1]+clip_start],
            "other_model_pred": [other_model_pred[0]+clip_start, other_model_pred[1]+clip_start],
        }
    with open("hd_epic_feedback_pred_examples.json", "w") as f:
        json.dump(filtered_dict, f, indent=4)



    