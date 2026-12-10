"use client";

import CallToAction from "../components/Home/CTA";
import CallToActionWithVideo from "../components/Home/CTA_ext";
import { ContainedPage } from "../components/PageWrap/ContainedPage";

const Home = () => {
  return (
    <ContainedPage>
      <CallToAction />
      <CallToActionWithVideo />
    </ContainedPage>
  );
};

export default Home;
