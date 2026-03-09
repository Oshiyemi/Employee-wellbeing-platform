import argparse
import json
import os
import sys
from typing import Dict, List


def emit(payload: Dict) -> None:
    print(json.dumps(payload))


def unavailable(reason: str) -> None:
    emit(
        {
            "status": "unavailable",
            "analyzedFrames": 0,
            "warnings": [reason],
        }
    )


def sample_video_frames(cv2, input_path: str, sample_fps: int, max_frames: int) -> List:
    capture = cv2.VideoCapture(input_path)
    fps = capture.get(cv2.CAP_PROP_FPS) or 24
    interval = max(1, int(fps / max(sample_fps, 1)))
    frames = []
    index = 0

    while capture.isOpened() and len(frames) < max_frames:
        ok, frame = capture.read()
        if not ok:
            break

        if index % interval == 0:
            frames.append(frame)

        index += 1

    capture.release()
    return frames


def aggregate_emotions(results: List[Dict]) -> Dict:
    emotion_totals: Dict[str, float] = {}

    for result in results:
        emotions = result.get("emotion", {})
        for emotion, value in emotions.items():
            emotion_totals[emotion] = emotion_totals.get(emotion, 0) + float(value)

    if not emotion_totals:
        return {
            "status": "unavailable",
            "analyzedFrames": 0,
            "warnings": ["No emotion scores were returned"],
        }

    frame_count = len(results)
    averaged = {
        emotion: round(total / frame_count, 2) for emotion, total in emotion_totals.items()
    }
    dominant_emotion = max(averaged, key=averaged.get)

    return {
        "status": "success",
        "analyzedFrames": frame_count,
        "dominantEmotion": dominant_emotion,
        "emotions": averaged,
        "warnings": [],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--sample-fps", type=int, default=1)
    parser.add_argument("--max-frames", type=int, default=5)
    args = parser.parse_args()

    if not os.path.exists(args.input):
        unavailable("Input media was not found")
        return

    try:
        import cv2
        from deepface import DeepFace
    except Exception as exc:
        unavailable(f"DeepFace dependencies unavailable: {exc}")
        return

    _, extension = os.path.splitext(args.input.lower())
    image_extensions = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
    frames = []

    if extension in image_extensions:
        frame = cv2.imread(args.input)
        if frame is not None:
            frames.append(frame)
    else:
        frames = sample_video_frames(cv2, args.input, args.sample_fps, args.max_frames)

    if not frames:
        unavailable("No frames could be extracted from the provided media")
        return

    analyses = []
    warnings = []

    for frame in frames[: args.max_frames]:
        try:
            result = DeepFace.analyze(
                img_path=frame,
                actions=["emotion"],
                enforce_detection=False,
                detector_backend="opencv",
            )
            if isinstance(result, list):
                result = result[0]
            analyses.append(result)
        except Exception as exc:
            warnings.append(str(exc))

    if not analyses:
        unavailable("DeepFace could not analyze any sampled frame")
        return

    aggregated = aggregate_emotions(analyses)
    aggregated["warnings"] = warnings[:3]
    emit(aggregated)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        unavailable(str(exc))
        sys.exit(0)
