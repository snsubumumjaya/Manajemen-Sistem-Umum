import React from 'react';

export default function Modal({ open, onClose, maxWidth = 'max-w-md', children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
      <div onClick={onClose} className="fixed inset-0 bg-zinc-900/50 backdrop-blur-xs" />
      <div className={`relative bg-white border border-zinc-200 rounded-2xl shadow-2xl w-full ${maxWidth} z-10 my-auto max-h-[90vh] overflow-y-auto`}>
        {children}
      </div>
    </div>
  );
}
