from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PIL import Image
import io
import traceback
from processor import ImageProcessor

app = FastAPI()

# 跨域配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

processor = None

@app.on_event("startup")
def load_model():
    global processor
    processor = ImageProcessor()

@app.post("/process")
async def process_image(file: UploadFile = File(...), action: str = Form(...)):
    try:
        print(f"\n>>> 收到请求: 【{action}】")
        img_data = await file.read()
        image = Image.open(io.BytesIO(img_data)).convert("RGB")
        
        if action == "remove_bg":
            result = processor.remove_background(image)
            fmt = "PNG"
        elif action == "upscale":
            result = processor.upscale(image)
            fmt = "JPEG"
        elif action == "resize":
            result = processor.resize_half(image)
            fmt = "JPEG"
        else:
            result = image
            fmt = "JPEG"

        buf = io.BytesIO()
        result.save(buf, format=fmt, optimize=True)
        buf.seek(0)
        
        print(f">>> 处理成功返回，大小: {len(buf.getvalue()) // 1024} KB")
        return StreamingResponse(
            io.BytesIO(buf.getvalue()), 
            media_type=f"image/{fmt.lower()}"
        )
    
    except Exception as e:
        print("!!! 后端运行出错 !!!")
        traceback.print_exc()
        return {"error": str(e)}, 500

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)