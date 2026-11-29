AI SHORTS STUDIO - COMPLETE LOCAL BUILD
=======================================

IMPORTANT
- Upload only videos you own or have permission to edit.
- This build accepts a local video upload. It does not download videos from YouTube URLs.
- Highlight selection is transcript-based (Whisper + scoring heuristics), not an external LLM.
- Output is vertical 1080x1920 with burned-in horizontal subtitles.

1) Install Python 3.10-3.12.
2) Install FFmpeg and make sure `ffmpeg -version` works in a NEW CMD terminal.
   Windows: install FFmpeg, add its bin folder to PATH, then reopen VS Code.
3) Open the backend folder in VS Code terminal:
   cd "path-to-project\backend"
4) Create and activate environment:
   python -m venv venv
   venv\Scripts\activate
5) Install packages:
   python -m pip install --upgrade pip
   python -m pip install -r requirements.txt
6) Start backend:
   python -m uvicorn main:app --reload
7) Open frontend/index.html using VS Code Live Server.
   If browser blocks local requests, run frontend using Live Server; backend is at
   http://127.0.0.1:8000 and API docs at http://127.0.0.1:8000/docs.

FIRST RUN
- Whisper downloads its "base" speech model automatically; internet is needed once.
- Processing can be slow on CPU. Start with a short MP4 (1-3 minutes) for testing.
- Keep the backend terminal open while using the website.
- Generated videos are saved in backend/outputs; uploaded source videos in backend/uploads.

TROUBLESHOOTING
- "FFmpeg is not installed": confirm `ffmpeg -version` works in a fresh terminal.
- Whisper install errors: use Python 3.10-3.12 and install PyTorch/Whisper in the venv.
- Browser connection error: make sure Uvicorn is running at http://127.0.0.1:8000.
- Subtitles filter error: install a full FFmpeg build with libass support.
- Large files can take a long time; try a short test video first.
