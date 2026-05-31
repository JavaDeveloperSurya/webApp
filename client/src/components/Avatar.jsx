import { initials } from "../utils/helpers";

export default function Avatar({ user, size = 44, online, showStatus = false }) {
  const px = { width: size, height: size, fontSize: size * 0.38 };
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={user.username}
          className="rounded-full object-cover w-full h-full"
        />
      ) : (
        <div
          className="rounded-full flex items-center justify-center text-white font-semibold select-none"
          style={{ ...px, background: user?.avatarColor || "#0088cc" }}
        >
          {initials(user?.username || "?")}
        </div>
      )}
      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-tg-panel ${
            online ? "bg-green-500" : "bg-gray-500"
          }`}
          style={{ width: size * 0.28, height: size * 0.28 }}
        />
      )}
    </div>
  );
}
