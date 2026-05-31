import { useEffect, useState } from "react";
import api from "../utils/api";
import { X, Play } from "./Icons";

export default function MediaGallery({ chatId, onClose, onView }) {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/chats/${chatId}/media`).then((res) => setMedia(res.data)).finally(() => setLoading(false));
  }, [chatId]);

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/50" onClick={onClose} />
      <div className="w-full max-w-md bg-tg-panel h-full overflow-y-auto animate-slideup">
        <div className="flex items-center justify-between p-4 border-b border-black/20 sticky top-0 bg-tg-panel z-10">
          <h2 className="font-semibold">Shared Media</h2>
          <button onClick={onClose} className="text-tg-muted hover:text-tg-text"><X /></button>
        </div>
        {loading ? (
          <div className="p-6 text-tg-muted text-sm">Loading…</div>
        ) : media.length === 0 ? (
          <div className="p-6 text-tg-muted text-sm">No media shared yet.</div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5 p-0.5">
            {media.map((m) => (
              <button key={m._id} onClick={() => onView(m.mediaUrl, m.type === "video" ? "video" : "image")}
                className="relative aspect-square overflow-hidden bg-black/30">
                {m.type === "video" ? (
                  <>
                    <video src={m.mediaUrl} className="w-full h-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center text-white/90"><Play /></span>
                  </>
                ) : (
                  <img src={m.mediaUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
