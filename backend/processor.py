import torch
from PIL import Image, ImageFilter
from transformers import AutoModelForImageSegmentation
from torchvision import transforms
import numpy as np

class ImageProcessor:
    def __init__(self):
        self.device = "cpu"
        print("--- 正在加载 AI 模型 (强制 FP32 模式) ---")
        self.model = AutoModelForImageSegmentation.from_pretrained(
            "ZhengPeng7/BiRefNet", 
            trust_remote_code=True
        )
        # 强制转为 Float32 以兼容办公本 CPU
        self.model.to(self.device).float()
        self.model.eval()
        
        self.transform_image = transforms.Compose([
            transforms.Resize((1024, 1024)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def remove_background(self, img: Image.Image):
        # 办公本性能保护：限制处理尺寸
        if max(img.size) > 1500:
            img.thumbnail((1500, 1500))
            
        orig_size = img.size
        input_tensor = self.transform_image(img).unsqueeze(0).to(self.device).to(torch.float32)
        
        with torch.no_grad():
            preds = self.model(input_tensor)[-1].sigmoid().cpu()
            
        mask = Image.fromarray((preds[0].squeeze().numpy() * 255).astype(np.uint8))
        mask = mask.resize(orig_size, resample=Image.BILINEAR)
        
        result = img.copy()
        result.putalpha(mask)
        print(f"--- 抠图完成: {orig_size[0]}x{orig_size[1]} ---")
        return result

    def upscale(self, img: Image.Image):
        w, h = img.size
        # 1. 2倍高质量缩放
        upscaled = img.resize((w * 2, h * 2), Image.Resampling.LANCZOS)
        # 2. 增加 AI 锐化效果，增强细节感知
        sharpened = upscaled.filter(ImageFilter.UnsharpMask(radius=2, percent=150, threshold=3))
        print(f"--- 高清化完成: {w}x{h} -> {w*2}x{h*2} ---")
        return sharpened

    def resize_half(self, img: Image.Image):
        w, h = img.size
        new_size = (w // 2, h // 2)
        resized = img.resize(new_size, Image.Resampling.LANCZOS)
        print(f"--- 缩图完成: {w}x{h} -> {new_size[0]}x{new_size[1]} ---")
        return resized