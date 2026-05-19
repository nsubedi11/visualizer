const get_video_url = (task_type, vid) => {
    if (["nlq", "nlq_feedback"].includes(task_type)) {
        return `/ego4d_clip/${vid}.mp4`
    } else if (["goalstep_nlq", "goalstep_nlq_feedback"].includes(task_type)) {
        return `/ego4d_video/${vid}.mp4`
    } else if (["hd_epic_nlq", "hd_epic_nlq_feedback"].includes(task_type)) {
        return `/hd_epic_video/${vid}.mp4`
    } else if (["nlq_compressed"].includes(task_type)) {
        return `/nlq_compressed_video/${vid}.mp4`
    } else {
        console.error("Unknown task type:", task_type);
        return null;
    }
}

export { get_video_url };