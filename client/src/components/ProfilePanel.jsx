import { useRef, useState } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Avatar from "./Avatar";
import { X, Camera, Bell } from "./Icons";

export default function ProfilePanel({ onClose }) {
  const { user, updateUser, logout } = useAuth();
  const { accent, setAccent, accents } = useTheme();
  const [bio, setBio] = useState(user.bio || "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [soundOn, setSoundOn] = useState(localStorage.getItem("soundOn") !== "false");
  const fileRef = useRef();

  const saveBio = async () => {
    setSaving(true);
    try {
      const res = await api.put("/users/me", { bio });
      updateUser(res.data);
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await api.post("/users/me/avatar", form);
      updateUser(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem("soundOn", String(next));
  };

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/50" onClick={onClose} />
      <div className="w-full max-w-sm bg-tg-panel h-full p-5 overflow-y-auto animate-slideup">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button onClick={onClose} className="text-tg-muted hover:text-tg-text">
            <X />
          </button>
        </div>

        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            <Avatar user={user} size={96} />
            <button
              onClick={() => fileRef.current.click()}
              className="absolute bottom-0 right-0 p-2 rounded-full text-white shadow"
              style={{ background: "var(--accent)" }}
            >
              <Camera size={16} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadAvatar} />
          </div>
          {uploading && <p className="text-xs text-tg-muted mt-2">Uploading…</p>}
          <h3 className="text-xl font-semibold mt-3">{user.username}</h3>
        </div>

        <label className="block mb-1 text-xs uppercase text-tg-muted">Bio</label>
        <div className="flex gap-2 mb-6">
          <input
            value={bio}
            maxLength={140}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A short one-liner about you"
            className="flex-1 bg-tg-panel2 rounded-xl px-3 py-2 text-sm outline-none"
          />
          <button
            onClick={saveBio}
            disabled={saving}
            className="px-4 rounded-xl text-white text-sm"
            style={{ background: "var(--accent)" }}
          >
            {saving ? "…" : "Save"}
          </button>
        </div>

        <label className="block mb-2 text-xs uppercase text-tg-muted">Accent color</label>
        <div className="flex gap-3 mb-6">
          {Object.entries(accents).map(([name, color]) => (
            <button
              key={name}
              onClick={() => setAccent(name)}
              className={`w-8 h-8 rounded-full ${accent === name ? "ring-2 ring-offset-2 ring-offset-tg-panel" : ""}`}
              style={{ background: color, "--tw-ring-color": color }}
            />
          ))}
        </div>

        <button
          onClick={toggleSound}
          className="w-full flex items-center justify-between bg-tg-panel2 rounded-xl px-4 py-3 mb-3"
        >
          <span className="flex items-center gap-2 text-sm"><Bell size={18} /> Notification sound</span>
          <span className={`w-10 h-6 rounded-full relative transition ${soundOn ? "" : "bg-gray-600"}`}
            style={{ background: soundOn ? "var(--accent)" : undefined }}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${soundOn ? "left-[18px]" : "left-0.5"}`} />
          </span>
        </button>

        <button
          onClick={logout}
          className="w-full mt-4 py-3 rounded-xl text-red-400 bg-tg-panel2 hover:bg-red-500/10 text-sm font-medium"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
