# server.py
from flask import Flask, request, jsonify, send_file
import os
import json
import pickle
import random
import re
import time
import glob
import sys
import pickle
import subprocess
import numpy as np
from gt_process import process_nlq_gt, process_moments_gt, process_nlq_feedback_gt, merge_gt_pred
from datetime import datetime


app = Flask(__name__)

# Function to read a JSON file from the current directory
def read_json_file(file_name):
    try:
        # Construct the file path
        file_path = os.path.join(os.getcwd(), file_name)
        # Read the file content
        with open(file_path, 'r') as file:
            file_content = file.read()
        # Parse the JSON content
        json_data = json.loads(file_content)
        # Return the parsed JSON data
        return json_data
    except Exception as error:
        # stderr
        print(f'Error reading or parsing the JSON file: {error}, {file_name}', file=sys.stderr)
        return None



def read_pickle_file(file_name):
    try:
        # Construct the file path
        file_path = os.path.join(os.getcwd(), file_name)

        # Read the file content
        with open(file_path, 'rb') as file:
            data = pickle.load(file)

        # Return the parsed data
        return data
    except Exception as error:
        # stderr
        print(f'Error reading or parsing the pickle file: {error}, {file_name}', file=sys.stderr)
        return None

NLQ_TRAIN_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/nlq_train_annotated.json"
NLQ_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/nlq_val_annotated.json"
NLQ_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/nlq_feedback_val.json"
# GOALSTEP_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/processed_goalstep_val_sorted.json"
# MOMENT_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/moments_val.json"
GOALSTEP_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/sampled_goalstep_val_with_nlq.json"
GOALSTEP_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/gs_feedback_val.json"
# HD_EPIC_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/new_hd_epic_val_with_nlq.json"
HD_EPIC_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/sampled_hd_epic_train_with_nlq.json"
HD_EPIC_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/hd_epic_feedback_val.json"

nlq_train = read_json_file(NLQ_TRAIN_PATH)
nlq_gt = read_json_file(NLQ_GT_PATH)
nlq_feedback_gt = read_json_file(NLQ_FEEDBACK_GT_PATH)
# goalstep_gt = read_json_file(GOALSTEP_GT_PATH)
goalstep_q_gt = read_json_file(GOALSTEP_Q_GT_PATH)
goalstep_feedback_gt = read_json_file(GOALSTEP_FEEDBACK_GT_PATH)
# moment_gt = read_json_file(MOMENT_GT_PATH)
hd_epic_q_gt = read_json_file(HD_EPIC_Q_GT_PATH)
hd_epic_feedback_gt = read_json_file(HD_EPIC_FEEDBACK_GT_PATH)



processed_nlq_train = process_nlq_gt(nlq_train)
processed_nlq_gt = process_nlq_gt(nlq_gt)
all_nlq_processed = {**processed_nlq_train, **processed_nlq_gt}

processed_nlq_feedback_gt = process_nlq_feedback_gt(nlq_feedback_gt)
# processed_goalstep_gt = process_nlq_gt(goalstep_gt, key="goalstep_queries")
# processed_moments_gt = process_moments_gt(moment_gt)
processed_goalstep_q_gt = process_nlq_gt(goalstep_q_gt, key="goalstep_nlq")
processed_goalstep_feedback_gt = process_nlq_feedback_gt(goalstep_feedback_gt, key="goalstep_nlq_feedbacks")
print("Len of processed_goalstep_feedback_gt:", len(processed_goalstep_feedback_gt))
processed_hd_epic_q_gt = process_nlq_gt(hd_epic_q_gt, key="hd_epic_queries")
processed_hd_epic_feedback_gt = process_nlq_feedback_gt(hd_epic_feedback_gt, key="hd_epic_nlq_feedbacks")

assert nlq_gt is not None, "NLQ GT is None"
assert nlq_feedback_gt is not None, "NLQ Feedback GT is None"
# assert goalstep_gt is not None, "Goalstep GT is None"
# assert moment_gt is not None, "Moment GT is None"
assert goalstep_q_gt is not None, "Goalstep Query GT is None"

TRAIN_DATA_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/cluster_moments_train_set.json"

@app.route('/api/get_train_data', methods=['GET'])
def get_train_data():
    train_data = read_json_file(TRAIN_DATA_PATH)
    return jsonify({"train_data": train_data})

def gaussian_blur(x, k=15, sigma=3):
    # generate 1D Gaussian kernel
    half = k // 2
    t = np.arange(-half, half + 1)
    kernel = np.exp(-(t**2) / (2 * sigma**2))
    kernel /= kernel.sum()
    return np.convolve(x, kernel, mode='same')

    

SAMPLED_FEEDBACK_ANNOTATIONS_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/visualizer/video-annotation-visualizer/filtered_new_sampled_nlq_feedback.json"
OUTPUT_FEEDBACK_COLLECTION_DIR = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/visualizer/video-annotation-visualizer/feedback_collections/"
FEEDBACK_TUTORIAL_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/visualizer/video-annotation-visualizer/server/tutorial.json"

os.makedirs(OUTPUT_FEEDBACK_COLLECTION_DIR, exist_ok=True)



@app.route('/api/get-dialog', methods=['POST'])
def get_dialog():
    data = request.get_json()
    dialog_path = data.get("dialogPath")
    if not os.path.exists(dialog_path):
        return jsonify({"error": "Dialog not found"}), 404
    all_dialogs = []
    for file in glob.glob(f"{dialog_path}/*.json"):
        dialog_data = read_json_file(file)
        dialog_data["gt_span"] = all_nlq_processed[dialog_data["annotation_uid"]]["gt_spans"][0]
        dialog_data["duration"] = all_nlq_processed[dialog_data["annotation_uid"]]["duration"]
        all_dialogs.append(dialog_data)

    return jsonify({"dialogs": all_dialogs})


@app.route('/api/get-feedback-tutorial', methods=['GET'])
def get_feedback_tutorial():
    feedback_annotations = read_json_file(FEEDBACK_TUTORIAL_PATH)
    final_feedbacks = []
    for fb in feedback_annotations:
        fb["feedback_anno_id"] = fb["id"]
        fb["clip_uid"] = fb["id"].split("__")[0]
        fb["query"] = fb["annos"][0]["query"]
        fb["feedback"] = fb["annos"][0]["feedback"]
        fb["pred_exact_time"] = fb["annos"][0]["pred_exact_time"]
        fb["gt_spans"] = fb["annos"][0]["window"]
        final_feedbacks.append(fb)

    return jsonify({"feedback_annotations": final_feedbacks})

def get_all_collected_feedback():
    all_feedback = []
    for file in glob.glob(os.path.join("/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/visualizer/video-annotation-visualizer/feedback_collections", "*.json")):
        feedback_data = read_json_file(file)
        all_feedback.extend(feedback_data)
    # Count feedback_anno_id occurrences
    feedback_count = {}
    for fb in all_feedback:
        fb_id = fb["feedback_anno_id"]
        if fb_id not in feedback_count:
            feedback_count[fb_id] = 0
        feedback_count[fb_id] += 1
    return feedback_count

@app.route('/api/get-feedback-annotations', methods=['POST'])
def get_feedback_annotations():
    data = request.get_json()
    user_id = data.get("userId")
    feedback_annotations = read_json_file(SAMPLED_FEEDBACK_ANNOTATIONS_PATH)
    print("Len of feedback_annotations:", len(feedback_annotations), file=sys.stderr)
    seen = set()
    completed_user_feedback_file = os.path.join(
        OUTPUT_FEEDBACK_COLLECTION_DIR,
        f"{user_id}.json"
    )
    completed_feedback_ids = set()
    completed_feedbacks = {}
    if os.path.exists(completed_user_feedback_file):
        completed_feedback_data = read_json_file(completed_user_feedback_file)
        for ann in completed_feedback_data:
            completed_feedbacks[ann["feedback_anno_id"]] = ann["human_feedback"]
            completed_feedback_ids.add(ann["feedback_anno_id"])
    else:
        # create empty file
        with open(completed_user_feedback_file, "w") as f:
            f.write("[]")
    final_feedbacks = []
    done_feedbacks = []
    for fb in feedback_annotations:
        fb_pair_key = "__".join(fb["id"].split("__")[:3])
        fb["feedback_anno_id"] = fb_pair_key
        fb["clip_uid"] = fb["id"].split("__")[0]
        fb["query"] = fb["annos"][0]["query"]
        fb["feedback"] = fb["annos"][0]["feedback"]
        fb["pred_exact_time"] = fb["annos"][0]["pred_exact_time"]
        fb["gt_spans"] = fb["annos"][0]["window"]
        if fb_pair_key in seen:
            continue
        seen.add(fb_pair_key)
        if fb["feedback_anno_id"] not in completed_feedback_ids:
            fb["human_feedback"] = ""
            final_feedbacks.append(fb)
        else:
            fb["human_feedback"] = completed_feedbacks[fb["feedback_anno_id"]]
            done_feedbacks.append(fb)
    print(f"Total feedbacks: {len(final_feedbacks) + len(done_feedbacks)}, Done: {len(done_feedbacks)}, To do: {len(final_feedbacks)}", file=sys.stderr)
        
    # filter final feedback to only include those with less than 2 collected feedbacks
    all_completed_feedback_count = get_all_collected_feedback()
    filtered_final_feedbacks = []
    for fb in final_feedbacks:
        fb_id = fb["feedback_anno_id"]
        if fb_id in all_completed_feedback_count and all_completed_feedback_count[fb_id] >= 2:
            continue
        filtered_final_feedbacks.append(fb)
    final_feedbacks = filtered_final_feedbacks

    print(f"Total feedbacks after filter:  {len(final_feedbacks) + len(done_feedbacks)}, Done: {len(done_feedbacks)}, To do: {len(final_feedbacks)}", file=sys.stderr)

    # sort feedback annotations
    # final_feedbacks = sorted(final_feedbacks, key=lambda x: (x['feedback_anno_id'].split("__")[2], x['feedback_anno_id'].split("__")[1]))
    # # rotate by random offset
    # offset = random.randint(0, len(final_feedbacks)-1)
    
    random.shuffle(final_feedbacks)
    final_feedbacks = done_feedbacks + final_feedbacks
    

    return jsonify({"feedback_annotations": final_feedbacks})


@app.route('/api/submit-feedback', methods=['POST'])
def submit_feedback():
    """Receive and store human feedback for a specific annotation."""

    try:
        start = time.time()
        print("Received feedback submission request", file=sys.stderr)
        data = request.get_json()
        user_id = data.get("userId")
        current_annotation_id = data.get("currentAnnotationId")
        human_feedback = data.get("humanFeedback", "").strip()

        if not current_annotation_id:
            return jsonify({"error": "Missing currentAnnotationId"}), 400
        if not human_feedback:
            return jsonify({"error": "Feedback cannot be empty"}), 400

        # Save feedback as a JSON file with timestamp
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_file = os.path.join(
            OUTPUT_FEEDBACK_COLLECTION_DIR,
            f"{user_id}.json"
        )

        with open(output_file, "r") as f:
            existing_feedbacks = json.load(f)


        feedback_payload = {
            "feedback_anno_id": current_annotation_id,
            "human_feedback": human_feedback,
            "timestamp": timestamp
        }
        found = False
        for idx, fb in enumerate(existing_feedbacks):
            if fb["feedback_anno_id"] == current_annotation_id:
                existing_feedbacks[idx] = feedback_payload
                found = True
                break
        if not found:
            existing_feedbacks.append(feedback_payload)

        with open(output_file, "w") as f:
            json.dump(existing_feedbacks, f, indent=4)

        end = time.time()

        print(f"Feedback for annotation {current_annotation_id} from user {user_id} stored in {output_file} in {end - start:.2f} seconds.", file=sys.stderr)

        return jsonify({
            "message": "Feedback successfully stored",
            "file": output_file
        })

    except Exception as e:
        end = time.time()
        print(f"Error storing feedback: {str(e)} in {end - start:.2f} seconds.", file=sys.stderr)
        print("Error handling feedback:", str(e), file=sys.stderr)
        return jsonify({"error": str(e)}), 500



@app.route('/api/get-search-domain-data', methods=['POST'])
def get_search_domain_data():
    data = request.get_json()
    search_domain_data_path = data.get('filePath')
    with open(search_domain_data_path, "rb") as f:
        search_domain_data = pickle.load(f)
    processed_data = []
    with open("/scratch/general/vast/u1472648/6424275/results/pred_mnaq_finetune/10384/nlq_val_pred.json") as f:
        preds = json.load(f)
    pred_dict = {item["annotation_uid"]: item for item in preds["results"]}
    for k, v in search_domain_data.items():
        curr_data ={
            "annotation_uid": k,
            "gt_spans": [[v["clip_start_sec"], v["clip_end_sec"]]],
        }
        nlq_anno_uid = k.split("__")[1]
        assert nlq_anno_uid in pred_dict, f"{nlq_anno_uid} not in pred_dict"
        if nlq_anno_uid in pred_dict:
            curr_data["ref_preds"] = [x[:2] for x in pred_dict[nlq_anno_uid]["predicted_times"]][:5]
        length = None
        if v["contains_scores"] is not None:
            contains_scores = np.array(v["contains_scores"])
            contains_scores = gaussian_blur(contains_scores, k=15, sigma=5)
            #min-max normalize
            if contains_scores.max() > contains_scores.min():
                contains_scores = (contains_scores - contains_scores.min()) / (contains_scores.max() - contains_scores.min())
            v["contains_scores"] = contains_scores.tolist()
            length = len(contains_scores)
        if v["not_contains_scores"] is not None:
            not_contains_scores = np.array(v["not_contains_scores"])
            not_contains_scores = gaussian_blur(not_contains_scores, k=15, sigma=5)
            #min-max normalize
            if not_contains_scores.max() > not_contains_scores.min():
                not_contains_scores = (not_contains_scores - not_contains_scores.min()) / (not_contains_scores.max() - not_contains_scores.min())
            not_contains_scores = 1 - not_contains_scores  # invert
            v["not_contains_scores"] = not_contains_scores.tolist()
            length = len(not_contains_scores)
        if v["temporal_scores"] is not None:
            length = len(v["temporal_scores"])
        if length is not None:
            gt_span = curr_data["gt_spans"][0]
            st = int(gt_span[0] * 30/16)
            en = int(gt_span[1] * 30/16)

            if st == en:
                if en < length:
                    en = en + 1
                else:
                    st = st - 1
            if en-st < 10:
                mid = (st+en)//2
                st = max(0, mid-5)
                en = min(length, mid+5)
            
            if v["contains_scores"] is not None:
                std_contains_score = np.std(v["contains_scores"][st:en])
                mean_contains_score = np.mean(v["contains_scores"][st:en])
                contains_cutoff = mean_contains_score - 3 * std_contains_score
                contains_mask = (np.array(v["contains_scores"]) >= 0.2).astype(int)
            if v["not_contains_scores"] is not None:
                std_not_contains_score = np.std(v["not_contains_scores"][st:en])
                mean_not_contains_score = np.mean(v["not_contains_scores"][st:en])
                not_contains_cutoff = mean_not_contains_score - 3 * std_not_contains_score
                not_contains_mask = (np.array(v["not_contains_scores"]) >= 0.2).astype(int)
            
            merged_mask = np.ones(length)
            if v["contains_scores"] is not None:
                merged_mask *= contains_mask
            if v["not_contains_scores"] is not None:
                merged_mask *= not_contains_mask
            if v["temporal_scores"] is not None:
                temporal_mask = (np.array(v["temporal_scores"]) >= 0.5).astype(int)
                merged_mask *= temporal_mask
            curr_data["merged_scores"] = merged_mask.tolist()
        
        curr_data.update(v)
        processed_data.append(curr_data)
    return jsonify({"search_domain_data": processed_data})


_fb_file_cache = {}  # path -> list of processed clip dicts

def load_feedback_file(path):
    if path in _fb_file_cache:
        return _fb_file_cache[path]
    raw = read_json_file(path)
    if raw is None:
        return None
    processed = []
    for k, v in raw.items():
        if isinstance(v, dict):
            curr = {"annotation_uid": k}
            curr.update(v)
            processed.append(curr)
        elif isinstance(v, list):
            processed.extend(v)
    _fb_file_cache[path] = processed
    print(f"Cached {len(processed)} clips from {path}", file=sys.stderr)
    return processed

@app.route('/api/get_feedback_data', methods=['POST'])
def get_feedback_data():
    data = request.get_json()
    feedback_data_path = data.get('path')
    page      = int(data.get('page', 0))
    page_size = int(data.get('pageSize', 0))  # 0 = return all

    processed_data = load_feedback_file(feedback_data_path)
    if processed_data is None:
        return jsonify({"error": "Could not load file"}), 404

    total = len(processed_data)
    if page_size > 0:
        start = page * page_size
        end   = min(start + page_size, total)
        sliced = processed_data[start:end]
    else:
        sliced = processed_data

    return jsonify({"feedback_data": sliced, "total": total, "page": page, "pageSize": page_size})

@app.route('/api/get_description_data', methods=['POST'])
def get_description_data():
    data = request.get_json()
    description_data_dir = data.get('path')
    all_description_data = {}
    for file in glob.glob(os.path.join(description_data_dir, "*.json")):
        all_description_data.update(read_json_file(file))
    processed_data = []
    for clip_uid, clip_descriptions in all_description_data.items():
        for description in clip_descriptions:
            if description["annotation_uid"].startswith("random"):
                continue
            curr_data = {
                "annotation_uid": description["annotation_uid"],
                "clip_uid": clip_uid,
                "description": description["description"],
                "response": description["response"],
                "span": description["span"],
                "duration": description["dur"],
            }
            processed_data.append(curr_data)
    

    return jsonify({"description_data": processed_data})



# POST route to check for specific files in the given directory
@app.route('/api/check-files', methods=['POST'])
def check_files():
    # Extract the directory path from the request body
    data = request.get_json()
    directory_path = data.get('path')

    print('Received directory path:', directory_path)

    # List of filenames to check
    # files_to_check = ['goalstep_val_pred.json', 'moment_val_pred.json', 'nlq_val_pred.json', 'nlq_feedback_val_pred.json', 'goalstep_nlq_val_pred.json', 'goalstep_nlq_feedback_val_pred.json', 'hd_epic_nlq_val_pred.json', 'hd_epic_nlq_feedback_val_pred.json']
    files_to_check = ['goalstep_val_pred.pkl', 'moment_val_pred.pkl', 'nlq_val_pred.pkl', 'nlq_feedback_val_pred.pkl', 'goalstep_nlq_val_pred.pkl', 'goalstep_nlq_feedback_val_pred.pkl', 'hd_epic_nlq_val_pred.pkl', 'hd_epic_nlq_feedback_val_pred.pkl']
    # Validate the input
    if not directory_path or not os.path.isabs(directory_path):
        return jsonify({
            'error': 'Invalid directory path. Please provide an absolute path.'
        }), 400

    # Check which files are available in the directory
    available_files = [file_name for file_name in files_to_check
                       if os.path.exists(os.path.join(directory_path, file_name))]

    # Return the result as a JSON response
    return jsonify({
        'availableFiles': available_files,
        'message': 'Some files are available.' if available_files else 'No specified files found.'
    })

def tIoU(t1, t2):
    if t1[0] >= t2[1] or t1[1] <= t2[0]:
        return 0.0
    intersection = min(t1[1], t2[1]) - max(t1[0], t2[0])
    union = max(t1[1], t2[1]) - min(t1[0], t2[0])
    return intersection / union

@app.route('/api/get-pred-data', methods=['POST'])
def get_file_data():
    # Extract the file path from the query parameters
    data = request.get_json()
    print(data)
    file_path = data.get('filePath')

    print('Received file path:', file_path)
    ref_pred_json = None
    # filename
    file_name = os.path.basename(file_path)

    if file_name == "nlq_val_pred.pkl":
        gt = processed_nlq_gt
        task_type = "nlq"
    elif file_name == "goalstep_val_pred.pkl":
        gt = processed_goalstep_gt
        task_type = "goalstep"
    elif file_name == "moment_val_pred.pkl":
        gt = processed_moments_gt
        task_type = "moments"
    elif file_name == "nlq_feedback_val_pred.pkl":
        gt = processed_nlq_feedback_gt
        task_type = "nlq_feedback"
        ref_file_path = file_path.replace("nlq_feedback_val_pred.pkl", "nlq_val_pred.pkl")
        if os.path.exists(ref_file_path):
            ref_pred_json = read_pickle_file(ref_file_path)
    elif file_name == "goalstep_nlq_val_pred.pkl":
        gt = processed_goalstep_q_gt
        task_type = "goalstep_nlq"
    elif file_name == "goalstep_nlq_feedback_val_pred.pkl":
        gt = processed_goalstep_feedback_gt
        task_type = "goalstep_nlq_feedback"
        ref_file_path = file_path.replace("goalstep_nlq_feedback_val_pred.pkl", "goalstep_nlq_val_pred.pkl")
        if os.path.exists(ref_file_path):
            ref_pred_json = read_pickle_file(ref_file_path)
    elif file_name == "hd_epic_nlq_val_pred.pkl":
        gt = processed_hd_epic_q_gt
        task_type = "hd_epic_nlq"
    elif file_name == "hd_epic_nlq_feedback_val_pred.pkl":
        gt = processed_hd_epic_feedback_gt
        task_type = "hd_epic_nlq_feedback"
        ref_file_path = file_path.replace("hd_epic_nlq_feedback_val_pred.pkl", "hd_epic_nlq_val_pred.pkl")
        if os.path.exists(ref_file_path):
            ref_pred_json = read_pickle_file(ref_file_path)
    else:
        return jsonify({
            'error': 'Invalid file name. Please provide a valid file name.'
        }), 400


    # Validate the input
    if not file_path or not os.path.isabs(file_path):
        return jsonify({
            'error': 'Invalid file path. Please provide an absolute path.'
        }), 400

    # Read the JSON data from the specified file
    json_data = read_pickle_file(file_path)

    print("Reading file:", file_path)

    # Check if the data was retrieved successfully
    if json_data is None:
        return jsonify({
            'error': 'File not found or could not be read.'
        }), 404

    # sample 200 from list
    # random.seed(98987)
    # if len(json_data["results"]) > 1000:
    #     # json_data["results"] = [x for x in json_data["results"] if "difficult" in x["annotation_uid"] or "pred-span" in x["annotation_uid"]]
    #     sampled = random.sample(json_data["results"], 1000)
    #     sampled+= [x for x in json_data["results"] if x["annotation_uid"] in ["53c86be4-190d-4410-8750-179a7edc70b3__f52e21c1-e254-468a-aab2-e8e59dc39dd8_10__f52e21c1-e254-468a-aab2-e8e59dc39dd8_10_pred-span__1"]]
    #     json_data["results"] = sampled

    pred_data = merge_gt_pred(gt, json_data, task_type=task_type, ref_pred_json=ref_pred_json)

    # Check if the data was retrieved successfully
    if pred_data is None:
        return jsonify({
            'error': 'File not found or could not be read.'
        }), 404

    json_data = {
        "prediction_data": pred_data,
        "task_type": task_type
    }

    # Return the JSON data as a response
    return jsonify(json_data)


# ── Text prediction visualizer routes ────────────────────────────────────────

CLIPS_DIR = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Clarify/data/videos/ego4d_videos"
GOALSTEP_CLIPS_DIR = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Clarify/data/videos/ego4d_goalstep_videos"
HD_EPIC_CLIPS_DIR = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Clarify/data/videos/hd_epic_videos"

_dur_cache = {}

def get_clip_duration(clip_uid):
    if clip_uid in _dur_cache:
        return _dur_cache[clip_uid]
    path = os.path.join(CLIPS_DIR, f"{clip_uid}.mp4")
    try:
        result = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
             '-of', 'default=noprint_wrappers=1:nokey=1', path],
            capture_output=True, text=True, timeout=10
        )
        dur = float(result.stdout.strip())
    except Exception:
        dur = None
    _dur_cache[clip_uid] = dur
    return dur

@app.route('/ego4d_clip/<clip_uid>.mp4')
def serve_clip(clip_uid):
    path = os.path.join(CLIPS_DIR, f"{clip_uid}.mp4")
    if not os.path.isfile(path):
        return jsonify({"error": "not found"}), 404
    return send_file(path, mimetype='video/mp4', conditional=True)

@app.route('/ego4d_video/<clip_uid>.mp4')
def serve_goalstep_clip(clip_uid):
    path = os.path.join(GOALSTEP_CLIPS_DIR, f"{clip_uid}.mp4")
    if not os.path.isfile(path):
        return jsonify({"error": "not found"}), 404
    return send_file(path, mimetype='video/mp4', conditional=True)

@app.route('/hd_epic_video/<clip_uid>.mp4')
def serve_hd_epic_clip(clip_uid):
    path = os.path.join(HD_EPIC_CLIPS_DIR, f"{clip_uid}.mp4")
    if not os.path.isfile(path):
        return jsonify({"error": "not found"}), 404
    return send_file(path, mimetype='video/mp4', conditional=True)


@app.route('/api/check-text-pred-files', methods=['POST'])
def check_text_pred_files():
    data = request.get_json()
    path = data.get('path', '').strip()
    if os.path.isfile(path):
        return jsonify({"stepFiles": [os.path.basename(path)],
                        "directoryPath": os.path.dirname(path)})
    if os.path.isdir(path):
        files = sorted(
            glob.glob(os.path.join(path, "*_predictions_step*.json")),
            key=lambda f: int(re.search(r'step(\d+)', f).group(1))
        )
        return jsonify({"stepFiles": [os.path.basename(f) for f in files],
                        "directoryPath": path})
    return jsonify({"error": "Path not found"}), 400


@app.route('/api/get-text-pred-data', methods=['POST'])
def get_text_pred_data():
    data = request.get_json()
    file_path = data.get('filePath', '').strip()
    if not os.path.isfile(file_path):
        return jsonify({"error": "File not found"}), 400
    with open(file_path) as f:
        payload = json.load(f)
    preds = payload.get('predictions', [])
    # detect metric type from task_type field first, then fall back to key detection
    metric_type = 'unknown'
    if preds:
        task_types = {p.get('task_type', '') for p in preds}
        if 'nlq' in task_types:
            metric_type = 'nlq'
        elif 'meteor' in preds[0]:
            metric_type = 'desc'
        elif 'precision' in preds[0]:
            metric_type = 'cat'
    # extract clean query from the formatted prompt string
    # for NLQ, parse gt span from reference and pred span from generated
    _span_re = re.compile(r'from\s+([\d.]+)\s+seconds?\s+to\s+([\d.]+)\s+seconds?', re.IGNORECASE)
    for p in preds:
        raw = p.get('prompt', '')
        m = re.search(r'user\n+(.*?)\nassistant', raw, re.DOTALL)
        p['query'] = m.group(1).strip() if m else raw.strip()
        # override clip_dur with actual file duration
        actual_dur = get_clip_duration(p.get('clip_uid', ''))
        if actual_dur is not None:
            p['clip_dur'] = actual_dur

        if p.get('task_type') == 'nlq':
            gm = _span_re.search(p.get('reference', ''))
            if gm:
                p['gt_start'] = float(gm.group(1))
                p['gt_end']   = float(gm.group(2))
            pm = _span_re.search(p.get('generated', ''))
            if pm:
                p['pred_start'] = float(pm.group(1))
                p['pred_end']   = float(pm.group(2))
            # per-sample IoU: pred span vs gt span
            ps, pe = p.get('pred_start'), p.get('pred_end')
            gs, ge = p.get('gt_start'), p.get('gt_end')
            if None not in (ps, pe, gs, ge):
                inter = max(0.0, min(pe, ge) - max(ps, gs))
                union = max(pe, ge) - min(ps, gs)
                p['iou'] = inter / union if union > 0 else 0.0
            else:
                p['iou'] = None

    # aggregate NLQ recall@1
    nlq_preds = [p for p in preds if p.get('task_type') == 'nlq']
    nlq_stats = {}
    if nlq_preds:
        ious = [p['iou'] for p in nlq_preds if p.get('iou') is not None]
        if ious:
            nlq_stats['recall_at_03'] = sum(1 for v in ious if v >= 0.3) / len(ious)
            nlq_stats['recall_at_05'] = sum(1 for v in ious if v >= 0.5) / len(ious)
            nlq_stats['mean_iou']     = sum(ious) / len(ious)
            nlq_stats['n']            = len(ious)

    return jsonify({
        "step": payload.get('step'),
        "metricType": metric_type,
        "nlqStats": nlq_stats,
        "predictions": preds,
    })


# ── Clarifying Q&A visualizer routes ─────────────────────────────────────────

@app.route('/api/check-clarify-files', methods=['POST'])
def check_clarify_files():
    data = request.get_json()
    path = data.get('path', '').strip()
    if os.path.isfile(path) and path.endswith('.json'):
        return jsonify({"files": [os.path.basename(path)],
                        "directoryPath": os.path.dirname(path)})
    if os.path.isdir(path):
        files = sorted(glob.glob(os.path.join(path, '*.json')))
        basenames = [os.path.basename(f) for f in files]
        return jsonify({"files": basenames, "directoryPath": path})
    return jsonify({"error": "Path not found or not a JSON file"}), 400


_clarify_cache = {}

@app.route('/api/get-clarify-data', methods=['POST'])
def get_clarify_data():
    data = request.get_json()
    file_path = data.get('filePath', '').strip()
    page      = int(data.get('page', 0))
    page_size = int(data.get('pageSize', 100))
    if not os.path.isfile(file_path):
        return jsonify({"error": "File not found"}), 400
    if file_path not in _clarify_cache:
        with open(file_path) as f:
            _clarify_cache[file_path] = json.load(f)
    all_entries = _clarify_cache[file_path]
    total = len(all_entries)
    start = page * page_size
    end   = min(start + page_size, total)
    page_entries = all_entries[start:end]
    for i, e in enumerate(page_entries):
        e['entry_idx'] = start + i
    return jsonify({
        "entries":  page_entries,
        "total":    total,
        "page":     page,
        "pageSize": page_size,
        "filename": os.path.basename(file_path),
    })


# ── Clarify Pred visualizer routes ───────────────────────────────────────────

CLARIFY_QA_VAL_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Clarify/clarify_qa_merged_text_val.json"

_clarify_qa_lookup = None  # annotation_uid -> {qa_pairs, questioner_prompt, ...}

def _get_clarify_qa_lookup():
    global _clarify_qa_lookup
    if _clarify_qa_lookup is not None:
        return _clarify_qa_lookup
    if not os.path.exists(CLARIFY_QA_VAL_PATH):
        _clarify_qa_lookup = {}
        return _clarify_qa_lookup
    with open(CLARIFY_QA_VAL_PATH) as f:
        data = json.load(f)
    _clarify_qa_lookup = {rec['annotation_uid']: rec for rec in data}
    print(f"Loaded {len(_clarify_qa_lookup)} clarify QA entries", file=sys.stderr)
    return _clarify_qa_lookup

_clarify_pred_cache = {}  # epoch_dir -> list of merged+joined entries

def _load_clarify_pred_epoch(epoch_dir, kfile=None):
    cache_key = (epoch_dir, kfile or '__all__')
    if cache_key in _clarify_pred_cache:
        return _clarify_pred_cache[cache_key]

    if kfile:
        pkl_files = [os.path.join(epoch_dir, kfile)]
    else:
        pkl_files = sorted(glob.glob(os.path.join(epoch_dir, 'val_k*_pred.pkl')))
    if not pkl_files:
        return None

    # Load file(s), deduplicate by query_id (preserves multiple combos per annotation)
    seen = set()
    all_preds = []
    for pkl_file in pkl_files:
        with open(pkl_file, 'rb') as f:
            for item in pickle.load(f):
                key = item.get('query_id', item['annotation_uid'])
                if key not in seen:
                    seen.add(key)
                    all_preds.append(item)

    entries = []
    for pred in all_preds:
        uid = pred['annotation_uid']
        if uid not in processed_nlq_gt:
            continue
        gt = processed_nlq_gt[uid]

        raw_times = pred.get('predicted_times', [])
        # sort by score descending
        raw_times = sorted(raw_times, key=lambda t: t[2], reverse=True)
        preds  = [[t[0], t[1]] for t in raw_times[:5]]
        scores = [t[2]          for t in raw_times[:5]]

        gt_spans = gt['gt_spans']
        overlaps = [max((tIoU(p, gs) for gs in gt_spans), default=0.0) for p in preds]
        top1_iou = overlaps[0] if overlaps else 0.0

        # Join clarify QA pairs
        qa_lookup = _get_clarify_qa_lookup()
        qa_rec = qa_lookup.get(uid, {})

        # Derive which QA pairs were used from query_id suffix (e.g. "uid__c1_3_0")
        # Fall back to clarify_ids field for new pkl files that save it explicitly
        query_id = pred.get('query_id', uid)
        if '__c' in query_id:
            combo_str = query_id.split('__c', 1)[1]          # "1_3_0"
            qa_indices = [int(x) for x in combo_str.split('_')]
            clarify_ids_used = [f"{uid}__qa{i}" for i in qa_indices]
        else:
            clarify_ids_used = pred.get('clarify_ids', [])

        entries.append({
            'query_id':          query_id,
            'annotation_uid':    uid,
            'clip_uid':          gt['clip_uid'],
            'query':             gt.get('query', ''),
            'gt_spans':          gt_spans,
            'preds':             preds,
            'scores':            scores,
            'overlaps':          overlaps,
            'labels':            gt.get('labels', [0]),
            'pred_labels':       [0] * len(preds),
            'duration':          gt['duration'],
            'top1_iou':          top1_iou,
            'clarify_ids_used':  clarify_ids_used,
            'qa_pairs':          qa_rec.get('qa_pairs', []),
            'questioner_prompt': qa_rec.get('questioner_prompt', ''),
            'template':          qa_rec.get('template', ''),
            'slot_x':            qa_rec.get('slot_x', ''),
            'clarifier_type':    qa_rec.get('clarifier_type', ''),
        })

    entries.sort(key=lambda x: x['top1_iou'])
    _clarify_pred_cache[cache_key] = entries
    print(f"Cached {len(entries)} clarify-pred entries from {epoch_dir} kfile={kfile}", file=sys.stderr)
    return entries


@app.route('/api/check-clarify-pred-dir', methods=['POST'])
def check_clarify_pred_dir():
    data = request.get_json()
    path = data.get('path', '').strip()
    if not os.path.isdir(path):
        return jsonify({'error': 'Directory not found'}), 400
    epoch_names = sorted([
        d for d in os.listdir(path)
        if os.path.isdir(os.path.join(path, d)) and d.startswith('epoch')
    ])
    if not epoch_names:
        return jsonify({'error': 'No epoch* directories found'}), 400
    epochs = []
    for ep in epoch_names:
        kfiles = sorted([
            f for f in os.listdir(os.path.join(path, ep))
            if f.startswith('val_k') and f.endswith('.pkl')
        ])
        epochs.append({'name': ep, 'kfiles': kfiles})
    return jsonify({'epochs': epochs, 'dirPath': path})


@app.route('/api/get-clarify-pred-data', methods=['POST'])
def get_clarify_pred_data():
    data      = request.get_json()
    dir_path  = data.get('dirPath', '').strip()
    epoch     = data.get('epoch', '').strip()
    kfile     = data.get('kfile', None)   # None or 'val_k0_pred.pkl' etc.; None = all merged
    page      = int(data.get('page', 0))
    page_size = int(data.get('pageSize', 100))

    epoch_dir = os.path.join(dir_path, epoch)
    if not os.path.isdir(epoch_dir):
        return jsonify({'error': f'Epoch directory not found: {epoch_dir}'}), 400

    entries = _load_clarify_pred_epoch(epoch_dir, kfile=kfile)
    if entries is None:
        return jsonify({'error': 'No val_k*_pred.pkl files found in epoch directory'}), 400

    total = len(entries)
    start = page * page_size
    end   = min(start + page_size, total)
    page_entries = [{**e, 'entry_idx': start + i} for i, e in enumerate(entries[start:end])]

    return jsonify({'entries': page_entries, 'total': total, 'page': page,
                    'pageSize': page_size, 'epoch': epoch, 'kfile': kfile})


# Start the server
if __name__ == '__main__':
    app.run(host='0.0.0.0', threaded=True, port=5000, debug=True)
