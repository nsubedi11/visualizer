import sys
import json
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
                for idx, anno in enumerate(ann_datum[anno_key]):
                    gt_anno = anno.copy()
                    if key == "goalstep_nlq":
                        gt_data_key = f"{ann_datum['annotation_uid']}_goalstep-nlq_{idx}"
                        gt_anno["clip_span"] = [gt_anno["clip_start"], gt_anno["clip_end"]]
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    elif key == "hd_epic_queries":
                        gt_data_key = f"{ann_datum['annotation_uid']}_hd-epic_{idx}"
                        gt_anno["clip_span"] = [gt_anno["clip_start"], gt_anno["clip_end"]]
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    else:
                        gt_data_key = f"{ann_datum['annotation_uid']}_{idx}"
                        gt_anno["gt_spans"] = [[gt_anno["clip_start_sec"], gt_anno["clip_end_sec"]]]
                    gt_anno["clip_uid"] = clip_uid
                    gt_anno["duration"] = clip_duration
                    gt_anno["labels"] = [0]
                    gt_dict[gt_data_key] = gt_anno
    return gt_dict

def process_nlq_feedback_gt(ground_truth):
    gt_dict = {}
    for video_datum in ground_truth["videos"]:
        for clip_datum in video_datum["clips"]:
            clip_uid = clip_datum["clip_uid"]
            clip_duration = clip_datum["video_end_sec"] - clip_datum["video_start_sec"]
            for ann_datum in clip_datum["annotations"]:
                for idx, anno in enumerate(ann_datum.get("nlq_feedbacks", [])):
                    gt_anno = anno.copy()
                    gt_data_key = f"{ann_datum['annotation_uid']}__{idx}"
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
                pred_timestamp = np.array(pred_datum["pred_timestamp"])
                vlen = round(pred_datum["vlen"] * 30/16)
                

                # print(len(pred_saliency), len(pred_timestamp), len(saliency_labels), vlen)
                gt_dict[gt_data_key]["saliency_labels"] = saliency_labels
                gt_dict[gt_data_key]["pred_saliency"] = pred_saliency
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
                    ref_key = gt_data_key
                elif task_type == "hd_epic_nlq_feedback":
                    ref_key = gt_data_key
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
    # return as list sorted by max overlap
    return sorted(gt_dict.values(), key=lambda x: x["max_overlap"])
