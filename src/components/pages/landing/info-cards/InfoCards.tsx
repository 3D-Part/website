'use client'

import React, { useEffect, useState } from "react";
import InfoCard from "./info-card/InfoCard";
import Container from "@/components/common/container/Container";
import useSettingsApi from "@/redux/api/useSettingsApi";
import { readDelivery, showsFreeLimit } from "@/shared/helper/delivery";

const InfoCards = () => {
  const { settings } = useSettingsApi();

  // Settings can arrive before this hydrates, while the server HTML always has
  // the default limit, so the real one has to wait until after hydration.
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => setIsHydrated(true), []);
  const delivery = readDelivery(settings.settings.delivery);
  const freeDeliveryLimit = isHydrated ? delivery.freeDeliveryLimit : 100;
  // free delivery switched off: the card does not promise it
  const freeShown = !isHydrated || showsFreeLimit(delivery);

  return (
    <Container className="px-4 py-[60px] w-full flex flex-col gap-5 items-center lg:flex-row lg:px-9 lg:pt-[84px] lg:pb-[104px]">
      <InfoCard
        borderColor="rgba(34, 197, 94, 1)"
        circleColor="rgba(34, 197, 94, 0.2)"
        title={freeShown ? "Besplatna dostava" : "Dostava na adresu"}
        subtitle={freeShown ? `Za narudžbe iznad ${freeDeliveryLimit}KM` : delivery.couriers.length ? "Izaberite poštu pri narudžbi" : "Na vašu adresu u cijeloj BiH"}
        icon={0}
      />
      <InfoCard
        borderColor="rgba(53, 205, 253, 1)"
        circleColor="rgba(53, 205, 253, 0.2)"
        title="Brza dostava"
        subtitle="Dostava u roku od 24-48h"
        icon={1}
      />
      <InfoCard
        borderColor="rgba(128, 0, 255, 1)"
        circleColor="rgba(128, 0, 255, 0.2)"
        title="500+ proizvoda"
        subtitle="Raspolažemo sa preko 500 proizvoda"
        icon={2}
      />
      <InfoCard
        borderColor="rgba(255, 138, 52, 1)"
        circleColor="rgba(255, 138, 52, 0.2)"
        title="24/7 Podrška"
        subtitle="Dostupni u svako doba dana"
        icon={3}
      />
    </Container>
  );
};

export default InfoCards;
