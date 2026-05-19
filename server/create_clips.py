import os
import json
import subprocess
import cv2
import numpy as np

json_path = "nlq_feedback_pred_examples.json"
output_root = "clips_output"
os.makedirs(output_root, exist_ok=True)


def run_ffmpeg(input_video, start, end, output_path):
    duration = end - start
    cmd = [
        "ffmpeg",
        "-y",
        "-ss", str(start),
        "-i", input_video,
        "-t", str(duration),
        "-c:v", "libx264",
        "-c:a", "aac",
        output_path
    ]
    print("Running:", " ".join(cmd))
    subprocess.run(cmd, check=True)



# Desired output shape (landscape 16:9)
CROP_H = 500
CROP_W = int(CROP_H * 16 / 9)  # ≈ 889



def resize_and_leftcrop_169(img, crop_h=500):
    crop_w = int(crop_h * 16 / 9)

    h, w = img.shape[:2]

    # Resize the image so the height = crop_h
    scale = crop_h / h
    new_w = int(w * scale)
    new_h = crop_h

    img = cv2.resize(img, (new_w, new_h))

    # Left crop (no centering)
    if new_w >= crop_w:
        return img[:, :crop_w]
    else:
        # If video too narrow, crop as much as possible — no padding
        return img[:, :new_w]


def uniformly_sample_frames(video_path, out_dir, num_frames=10):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print("Cannot open:", video_path)
        return

    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total <= 0:
        print("No frames in:", video_path)
        return

    indices = np.linspace(0, total - 1, num_frames).astype(int)

    for i, idx in enumerate(indices):
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if not ret:
            continue

        frame = resize_and_leftcrop_169(frame, crop_h=CROP_H)

        out_path = os.path.join(out_dir, f"frame_{i:03d}.jpg")
        cv2.imwrite(out_path, frame)

    cap.release()


# -------------------------------
# PROCESS JSON
# -------------------------------

with open(json_path, "r") as f:
    data = json.load(f)

for key, sample in data.items():
    clip_uid = sample["clip_uid"]

    # Determine the actual video file
    if os.path.isdir(clip_uid):
        vids = [f for f in os.listdir(clip_uid)
                if f.endswith((".mp4", ".mov", ".mkv"))]
        if len(vids) == 0:
            print(f"No video inside {clip_uid}")
            continue
        input_video = os.path.join(clip_uid, vids[0])
    else:
        input_video = clip_uid

    # Output directory for frames
    out_dir = os.path.join(output_root, key)
    os.makedirs(out_dir, exist_ok=True)
    clip_types = {
        "gt_span": sample["gt_span"],
        "final_pred": sample["final_pred"],
        "initial_pred": sample["initial_pred"],
        "other_model_pred": sample["other_model_pred"]
    }

    # Create temporal clips + 10-frame samples for each
    for name, (start, end) in clip_types.items():
        clip_path = os.path.join(out_dir, f"{name}.mp4")

        try:
            run_ffmpeg(input_video, start, end, clip_path)
        except subprocess.CalledProcessError:
            print("ffmpeg failed:", key, name)
            continue

        # Directory for frame samples
        frames_dir = os.path.join(out_dir, f"{name}_frames")
        os.makedirs(frames_dir, exist_ok=True)
        uniformly_sample_frames(clip_path, frames_dir, num_frames=10)

    print("Sampling from:", input_video)
    uniformly_sample_frames(input_video, out_dir, num_frames=10)

print("Done.")