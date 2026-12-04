"use client";

import Button from "@/components/common/button/Button";
import Heading3 from "@/components/common/text/heading/Heading3";
import Paragraph from "@/components/common/text/paragraph/Paragraph";
import { useAppSelector } from "@/redux/hooks";
import { successfulOrderSelector } from "@/redux/slices/cart/cartSelectors";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import React, { useEffect } from "react";

const Successful = () => {
  const router = useRouter();
  const data = useAppSelector(successfulOrderSelector);

  const dataDiscount = Number(data?.discount);

  useEffect(() => {
    if (!data) {
      router.push("/");
    }
  }, []);


  return (
    <main className="min-h-screen px-4">
      <motion.div
        className="pt-[68px] pb-8  mx-auto w-full max-w-[588px] flex flex-col justify-center items-center h-full"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="w-[164px] h-[164px] animate-pulse">
          <Image
            alt="failed"
            src={"/assets/img/successful.svg"}
            width={164}
            height={164}
            className=""
          />
        </div>
        <Heading3 className="text-center">Hvala na narudžbi!</Heading3>
        <Paragraph size="L" weight="Regular" className="mt-3 text-center">
          Potvrda o narudžbi je poslata na mail {data?.email}
        </Paragraph>

        <div className="grid grid-cols-[60%40%] gap-2 rounded-2xl mt-9 w-full overflow-hidden">
          <div className="flex text-lg font-bold text-white bg-neutral-700 px-4 py-[21px]">
            Broj narudžbe #
          </div>
          <div className="flex text-lg font-bold text-white bg-neutral-700 px-4 py-[21px]">
            {data?.orderNumber}
          </div>

          <div className="flex text-lg font-normal text-white bg-neutral-700 px-4 py-[21px]">
            Kupljeni proizvodi {`(${data?.products.length})`}
          </div>
          <div className="flex text-lg font-normal text-white bg-neutral-700 px-4 py-[21px]">
            <span className={dataDiscount ? "line-through" : ""}>
              {" "}
              {data?.price} KM
            </span>{" "}
            {dataDiscount !== 0 && data?.price && (
              <span className="ml-1">
                {" "}
                {data?.price - data?.price * (dataDiscount / 100)} KM
              </span>
            )}
          </div>

          {/* each product with the price it was ordered at; a tier price shows
              the price it had without the tier */}
          {data?.products.map((line) => (
            <React.Fragment key={line.id}>
              <div className="flex text-base font-normal text-neutral-200 bg-neutral-800 px-4 py-3">
                {line.name} × {line.quantity}
              </div>
              <div className="flex flex-col text-base font-normal text-white bg-neutral-800 px-4 py-3">
                {line.regularPrice ? (
                  <span className="text-xs text-neutral-400 line-through">
                    {(Number(line.regularPrice) * line.quantity).toFixed(2)} KM
                  </span>
                ) : null}
                <span className={line.tierDiscount ? "text-success-500" : ""}>
                  {(Number(line.price) * line.quantity).toFixed(2)} KM
                  {line.tierDiscount ? (
                    <span className="ml-2 text-xs">vaš popust -{line.tierDiscount}%</span>
                  ) : null}
                </span>
              </div>
            </React.Fragment>
          ))}

          <div className="flex text-lg font-normal text-white bg-neutral-700 px-4 py-[21px]">
            Dostava{data?.deliveryCourier ? ` (${data.deliveryCourier})` : ""}
          </div>
          <div className="flex text-lg font-normal text-white bg-neutral-700 px-4 py-[21px]">
            {data?.shippingPrice} KM
          </div>

          <div className="flex text-lg font-bold text-white bg-neutral-700 px-4 py-[21px]">
            UKUPNO
          </div>
          <div className="flex text-lg font-bold text-white bg-neutral-700 px-4 py-[21px]">
            {Number(data?.total)} KM
          </div>
        </div>

        <Button
          onClick={() => {
            router.push("/");
          }}
          type="primary"
          size="L"
          className="w-full mt-16"
        >
          <Paragraph size="M" weight="Bold">
            Vrati se na sajt
          </Paragraph>
        </Button>
      </motion.div>
    </main>
  );
};

export default Successful;
