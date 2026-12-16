import React, { ReactNode } from "react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  // Wide dialogs (for example, picking points on a photo).
  wide?: boolean;
};

const Modal = ({ isOpen, onClose, children, wide }: Props) => {
  if (!isOpen) return null;

  return (
    // "visible": the modal may be opened from a hidden pull-down menu.
    <div className="visible pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div
        className={
          "bg-white dark:bg-black rounded-lg shadow-lg w-full mx-auto relative " +
          (wide ? "max-w-[min(95vw,1100px)]" : "max-w-lg")
        }
      >
        <div>
          <button
            className="absolute top-2 right-2.5 text-gray-600 w-8 h-8 text-3xl"
            onClick={onClose}
          >
            &#x2715; {/* Close Icon */}
          </button>
        </div>
        <div className=" p-6 overflow-auto h-full max-h-[85vh]">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
