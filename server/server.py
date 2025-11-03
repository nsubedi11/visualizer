# server.py
from flask import Flask, request, jsonify
import os
import json
import pickle
import random
import glob
import sys
import pickle
import numpy as np
from gt_process import process_nlq_gt, process_moments_gt, process_nlq_feedback_gt, merge_gt_pred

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

NLQ_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/nlq_val_annotated.json"
NLQ_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/nlq_feedback_val.json"
# GOALSTEP_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/processed_goalstep_val_sorted.json"
# MOMENT_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/moments_val.json"
GOALSTEP_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/sampled_goalstep_val_with_nlq.json"
GOALSTEP_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/gs_feedback_val.json"
# HD_EPIC_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/new_hd_epic_val_with_nlq.json"
HD_EPIC_Q_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/annotations/sampled_hd_epic_train_with_nlq.json"
HD_EPIC_FEEDBACK_GT_PATH = "/uufs/chpc.utah.edu/common/home/alhalah-group1/users/nikesh/Ego4d_NLQ_baseline/NLQ_Feedback/data/hd_epic_feedback_val.json"


nlq_gt = read_json_file(NLQ_GT_PATH)
nlq_feedback_gt = read_json_file(NLQ_FEEDBACK_GT_PATH)
# goalstep_gt = read_json_file(GOALSTEP_GT_PATH)
goalstep_q_gt = read_json_file(GOALSTEP_Q_GT_PATH)
goalstep_feedback_gt = read_json_file(GOALSTEP_FEEDBACK_GT_PATH)
# moment_gt = read_json_file(MOMENT_GT_PATH)
hd_epic_q_gt = read_json_file(HD_EPIC_Q_GT_PATH)
hd_epic_feedback_gt = read_json_file(HD_EPIC_FEEDBACK_GT_PATH)

processed_nlq_gt = process_nlq_gt(nlq_gt)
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


@app.route('/api/get_feedback_data', methods=['POST'])
def get_feedback_data():
    data = request.get_json()
    feedback_data_path = data.get('path')
    feedback_data = read_json_file(feedback_data_path)
    processed_data = []
    for k, v in feedback_data.items():
        curr_data ={
            "annotation_uid": k,
        }
        curr_data.update(v)
        processed_data.append(curr_data)

    return jsonify({"feedback_data": processed_data})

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
    random.seed(44241)
    if len(json_data["results"]) > 1000:
        json_data["results"] = random.sample(json_data["results"], 200)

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


# Start the server
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
