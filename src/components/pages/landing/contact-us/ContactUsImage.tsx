"use client";
import Image from "next/image";
import React from "react";
import useSettingsApi from "@/redux/api/useSettingsApi";

const ContactUsImage = () => {
  const { settings } = useSettingsApi();
  // the picture uploaded in the admin (Website → Contact block), or the site's own
  const key = (settings?.settings as { contactSection?: { image?: string } } | undefined)?.contactSection?.image;
  const src = key ? `${process.env.NEXT_PUBLIC_AMAZON_IMAGES}/${key}` : "/assets/img/contact-us.png";

  return (
    <div className="mb-20 md:mb-0 md:w-1/2 ">
      <div
        // initial="hidden"
        // whileInView="visible"
        // viewport={{ once: true }}
        // transition={{ duration: 0.5 }}
        // variants={{
        //   visible: { opacity: 1, x: 0 },
        //   hidden: { opacity: 0, x: -100 },
        // }}
        className="relative w-auto h-0 pb-[59.407407407%] "
      >
        <Image
          src={src}
          alt="3D machine printing"
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover rounded-lg"
        />
      </div>
    </div>
  );
};

export default ContactUsImage;
