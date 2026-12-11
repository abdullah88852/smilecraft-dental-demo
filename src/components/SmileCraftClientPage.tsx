"use client";

import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { AboutSection } from "./AboutSection";
import { DentistsSection } from "./DentistsSection";
import { TreatmentsSection } from "./TreatmentsSection";
import { WhyChooseUsSection } from "./WhyChooseUsSection";
import { AppointmentSection } from "./AppointmentSection";
import { HomepageReviewsSection } from "./HomepageReviewsSection";
import { FaqSection } from "./FaqSection";
import { ContactMapFooter } from "./ContactMapFooter";
import { FloatingWhatsApp } from "./FloatingWhatsApp";
import { TREATMENTS } from "@/data/clinicData";

export function SmileCraftClientPage() {
  const [selectedTreatmentId, setSelectedTreatmentId] = useState(
    TREATMENTS[0].id
  );
  const [selectedDentistId, setSelectedDentistId] = useState("any");

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-navy-900">
        <Navbar />
        <main id="main-content" className="flex-1">
          <HeroSection />
          <AboutSection />
          <DentistsSection onSelectDentist={setSelectedDentistId} />
          <TreatmentsSection />
          <WhyChooseUsSection />
          <AppointmentSection
            selectedTreatmentId={selectedTreatmentId}
            onChangeTreatment={setSelectedTreatmentId}
            selectedDentistId={selectedDentistId}
            onChangeDentist={setSelectedDentistId}
          />
          <HomepageReviewsSection />
          <FaqSection />
        </main>
        <ContactMapFooter />
        <FloatingWhatsApp />
      </div>
    </MotionConfig>
  );
}
