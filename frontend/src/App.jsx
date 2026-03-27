import React, { useState } from 'react';
import { Upload, ImageIcon, Wand2, Download, Loader2, Maximize2, Minimize2, RotateCcw, Trash2 } from 'lucide-react';

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('remove_bg');
  
  // 记录分辨率信息
  const [origInfo, setOrigInfo] = useState({ w: 0, h: 0 });
  const [resInfo, setResInfo] = useState({ w: 0, h: 0 });

  const onUpload = (e) => {
    const f = e.target.files[0];
    if (f) {
      if (preview) URL.revokeObjectURL(preview);
      setFile(f);
      const url = URL.createObjectURL(f);
      setPreview(url);
      setResult(null);

      // 获取原图分辨率
      const img = new Image();
      img.onload = () => setOrigInfo({ w: img.width, h: img.height });
      img.src = url;
    }
  };

  const resetAll = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setLoading(false);
  };

  const runAction = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('action', mode);

    try {
      const response = await fetch('http://localhost:8000/process', { method: 'POST', body: fd });
      if (!response.ok) throw new Error('Error');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setResult(url);

      // 获取处理后分辨率
      const img = new Image();
      img.onload = () => setResInfo({ w: img.width, h: img.height });
      img.src = url;
    } catch (e) {
      alert("处理失败，请检查后端状态");
    }
    setLoading(false);
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-900 font-sans overflow-hidden">
      {/* 侧边栏 */}
      <div className="w-80 bg-white border-r border-slate-200 p-6 flex flex-col gap-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-100">
            <Wand2 size={24}/>
          </div>
          <h1 className="text-xl font-bold tracking-tight">PicEdit AI</h1>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 mb-1">功能选择</p>
          {[
            { id: 'remove_bg', label: '智能抠图', icon: <Trash2 size={18}/> },
            { id: 'upscale', label: '高清化 (2x)', icon: <Maximize2 size={18}/> },
            { id: 'resize', label: '缩图 (50%)', icon: <Minimize2 size={18}/> },
          ].map(t => (
            <button key={t.id} onClick={() => { setMode(t.id); setResult(null); }} 
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${mode === t.id ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-100 text-slate-600'}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <button onClick={resetAll} className="w-full py-3 text-slate-400 hover:text-rose-500 transition-colors font-semibold flex items-center justify-center gap-2">
            <RotateCcw size={16}/> 重新开始
          </button>
          <button onClick={runAction} disabled={!file || loading}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 disabled:bg-slate-200 transition-all flex justify-center items-center gap-2 text-lg shadow-lg shadow-slate-200">
            {loading ? <Loader2 className="animate-spin"/> : "立即执行"}
          </button>
        </div>
      </div>

      {/* 主展示区 */}
      <main className="flex-1 p-8 grid grid-cols-2 gap-8 bg-slate-50">
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-end px-2">
            <h3 className="font-bold text-slate-400 text-xs uppercase tracking-widest">Original 图片</h3>
            {file && <span className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200 text-slate-500">{origInfo.w} × {origInfo.h}</span>}
          </div>
          <div className="flex-1 bg-white border-2 border-dashed border-slate-200 rounded-[32px] overflow-hidden flex items-center justify-center relative bg-slate-50/50">
            {preview ? <img src={preview} className="max-w-full max-h-full object-contain p-4 drop-shadow-lg" /> : (
              <label className="cursor-pointer text-slate-400 flex flex-col items-center gap-2">
                <div className="p-6 bg-white rounded-full shadow-sm mb-2"><Upload size={32} className="text-indigo-500"/></div>
                <span className="font-bold text-slate-600">点击上传图片</span>
                <input type="file" className="hidden" onChange={onUpload} accept="image/*" />
              </label>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-end px-2">
            <h3 className="font-bold text-slate-400 text-xs uppercase tracking-widest">AI Result 结果</h3>
            {result && <span className="text-xs font-mono bg-indigo-600 px-2 py-1 rounded text-white shadow-sm">{resInfo.w} × {resInfo.h}</span>}
          </div>
          <div className="flex-1 bg-white border border-slate-200 rounded-[32px] overflow-hidden flex items-center justify-center relative bg-[url('https://www.transparenttextures.com/patterns/checkerboard.png')]">
            {result ? (
              <div className="w-full h-full flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
                <img src={result} className="max-w-full max-h-full object-contain drop-shadow-2xl" />
                <a href={result} download={`picedit_result.png`} className="absolute bottom-8 right-8 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 hover:bg-indigo-700 shadow-xl transition-transform active:scale-95">
                  <Download size={20}/> 下载保存
                </a>
              </div>
            ) : (
              <div className="text-slate-300 flex flex-col items-center gap-4">
                {loading ? <Loader2 size={48} className="animate-spin text-indigo-500" /> : <Wand2 size={48} className="opacity-20" />}
                <p className="font-medium">{loading ? "AI 深度计算中..." : "等待指令"}</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;