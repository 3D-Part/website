"use client";
import Heading2 from "@/components/common/text/heading/Heading2";
import Paragraph from "@/components/common/text/paragraph/Paragraph";
import useSettingsApi from "@/redux/api/useSettingsApi";
import Link from "next/link";
import React from "react";
import ContactUsButton from "./ContactUsButton";

type ContactItem = { id: string; label: string; value: string; link: string };
type ContactSection = { title: string; text: string; buttonLabel: string; image?: string; items: ContactItem[] };

// what the block always said, until the admin saves their own
const DEFAULT_SECTION: ContactSection = {
  title: "Povežite se sa 3D Part timom",
  text:
    "3D Part je vaš izbor za sve vrste 3D printanih dijelova i pribora! Naš je cilj pružiti vam **iznimnu kvalitetu proizvoda i usluga**, kako bismo zadovoljili sve vaše potrebe u 3D printanju. Ako imate pitanja, prijedloge ili trebate tehničku podršku, naš stručni tim je uvijek spreman pomoći.\n\n" +
    "Slobodno nas kontaktirajte putem e-maila, telefona ili društvenih mreža, a mi ćemo vam se rado obratiti u najkraćem mogućem roku. Bez obzira na vaše potrebe, možete računati na našu podršku i stručnost.",
  buttonLabel: "Kontaktirajte nas",
  items: [],
};

// **…** is bold; everything else is plain text
const withBold = (paragraph: string) =>
  paragraph.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <span key={i} className="font-bold">
        {part.slice(2, -2)}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );

const ContactUsText = () => {
  const { settings } = useSettingsApi();
  const saved = (settings?.settings as { contactSection?: ContactSection } | undefined)?.contactSection;
  const section = saved?.title ? saved : DEFAULT_SECTION;
  const paragraphs = section.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="md:w-1/2">
      <Heading2 className="mb-6">{section.title}</Heading2>
      {paragraphs.map((paragraph, i) => (
        <Paragraph key={i} size="M" weight="Regular" className={i > 0 ? "mt-4" : ""}>
          {withBold(paragraph)}
        </Paragraph>
      ))}

      {section.items?.length > 0 && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {section.items.map((item) => {
            const body = (
              <>
                {item.label && <span className="text-neutral-300">{item.label}: </span>}
                <span className="font-semibold">{item.value}</span>
              </>
            );
            const external = /^https?:/.test(item.link);
            return (
              <li key={item.id} className="rounded-lg bg-white/10 px-3 py-2 text-sm">
                {item.link ? (
                  <Link
                    href={item.link}
                    className="hover:underline"
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ContactUsButton label={section.buttonLabel || DEFAULT_SECTION.buttonLabel} />
    </div>
  );
};

export default ContactUsText;
