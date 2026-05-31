import { X, Download } from "./Icons";

export default function ImageViewer({ url, type, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute top-4 right-4 flex gap-3">
        <a href={url} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
          className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><Download /></a>
        <button onClick={onClose} className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"><X /></button>
      </div>
      <div onClick={(e) => e.stopPropagation()} className="max-w-full max-h-full">
        {type === "video" ? (
          <video src={url} controls autoPlay className="max-w-full max-h-[90vh] rounded-lg" />
        ) : (
          <img src={url} alt="" className="max-w-full max-h-[90vh] rounded-lg object-contain" />
        )}
      </div>
    </div>
  );
}
