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
import { StackingSection } from "./motion/StackingSection";

export function SmileCraftClientPage() {
  const [selectedTreatmentId, setSelectedTreatmentId] = useState(
    TREATMENTS[0].id
  );
  const [selectedDentistId, setSelectedDentistId] = useState("any");

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Navbar />
      <main id="main-content" className="flex-1">
        <StackingSection index={0} disableDimming>
          <HeroSection />
        </StackingSection>
        <StackingSection index={1}>
          <TrustStripSection />
        </StackingSection>
        <StackingSection index={2}>
          <NeedSelectorSection />
        </StackingSection>
        <StackingSection index={3}>
          <AboutSection />
        </StackingSection>
        <StackingSection index={4}>
          <TreatmentsSection featuredOnly />
        </StackingSection>
        <StackingSection index={5}>
          <DentistsSection onSelectDentist={setSelectedDentistId} />
        </StackingSection>
        <StackingSection index={6}>
          <WhyChooseUsSection />
        </StackingSection>
        <StackingSection index={7}>
          <HomepageReviewsSection />
        </StackingSection>
        <StackingSection index={8}>
          <AppointmentSection
            selectedTreatmentId={selectedTreatmentId}
            onChangeTreatment={setSelectedTreatmentId}
            selectedDentistId={selectedDentistId}
            onChangeDentist={setSelectedDentistId}
          />
        </StackingSection>
        <StackingSection index={9} isLast>
          <FaqSection compactHome />
        </StackingSection>
      </main>
      <div className="relative z-20 bg-white">
        <ContactMapFooter compactHome />
      </div>
    </div>
  );
}
