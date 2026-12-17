"use client";
import { useAppDispatch } from "@/redux/hooks";
import { changeIsContactModalVisible } from "@/redux/slices/ui/uiSlice";
import React from "react";

const ContactUsButton: React.FC<{ label?: string }> = ({ label = "Kontaktirajte nas" }) => {
  const dispatch = useAppDispatch();

  return (
    <div>
      <div
        className={`px-4 transition-all font-bold text-sm w-full mt-6 md:w-fit bg-primary-500 hover:bg-primary-400 active:bg-primary-600 disabled:bg-[rgba(59,130,246,0.5)] disabled:text-neutral-400 ${"py-3"} rounded-lg flex justify-center items-center
        disabled:cursor-not-allowed`}
        onClick={() => dispatch(changeIsContactModalVisible(true))}
      >
        {label}
      </div>
    </div>
  );
};

export default ContactUsButton;
