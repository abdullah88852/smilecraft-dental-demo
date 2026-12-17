"use client";

import { useState } from "react";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { TrustStripSection } from "./TrustStripSection";
import { NeedSelectorSection } from "./NeedSelectorSection";
import { AboutSection } from "./AboutSection";
import { TreatmentsSection } from "./TreatmentsSection";
import { DentistsSection } from "./DentistsSection";
import { WhyChooseUsSection } from "./WhyChooseUsSection";
import { HomepageReviewsSection } from "./HomepageReviewsSection";
import { AppointmentSection } from "./AppointmentSection";
import { FaqSection } from "./FaqSection";
import { ContactMapFooter } from "./ContactMapFooter";
import { TREATMENTS } from "@/data/clinicData";

export function SmileCraftClientPage() {
  const [selectedTreatmentId, setSelectedTreatmentId] = useState(
    TREATMENTS[0].id
  );
  const [selectedDentistId, setSelectedDentistId] = useState("any");

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <HeroSection />
        <TrustStripSection />
        <NeedSelectorSection />
        <AboutSection />
        <TreatmentsSection featuredOnly />
        <DentistsSection onSelectDentist={setSelectedDentistId} />
        <WhyChooseUsSection />
        <HomepageReviewsSection />
        <AppointmentSection
          selectedTreatmentId={selectedTreatmentId}
          onChangeTreatment={setSelectedTreatmentId}
          selectedDentistId={selectedDentistId}
          onChangeDentist={setSelectedDentistId}
        />
        <FaqSection compactHome />
      </main>
      <ContactMapFooter compactHome />
    </div>
  );
}
