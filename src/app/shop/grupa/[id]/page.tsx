import Container from "@/components/common/container/Container";
import SaleProducts from "@/components/pages/shop/sale/SaleProducts";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cached } from "../../../../../services/setup";
import { HomeSection, groupHasPage } from "@/shared/helper/homeSections";

type PageProps = {
    params: Promise<{ id: string }>;
};

// Made on every visit from fresh shop data (services/setup.ts), so a change
// in the admin shows at once.

/** The admin's product group of this address, when it has a page (published, or a home slider). */
const findGroup = async (id: string): Promise<HomeSection | null> => {
    const base = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (!base) return null;
    try {
        const response = await fetch(`${base}shop/settings`, { next: cached });
        if (!response.ok) return null;
        const data = await response.json();
        const groups: any[] = Array.isArray(data?.settings?.homeSections) ? data.settings.homeSections : [];
        return groups.find((group) => group?.id === id && groupHasPage(group)) ?? null;
    } catch {
        return null;
    }
};

export const generateMetadata = async (props: PageProps): Promise<Metadata> => {
    const { id } = await props.params;
    const group = await findGroup(decodeURIComponent(id));
    const title = group ? `${group.title} — 3D Parts` : "3D Parts";
    const description = group ? `${group.title}: pregled proizvoda u 3D Part prodavnici.` : undefined;
    return {
        title,
        description,
        alternates: { canonical: `/shop/grupa/${id}` },
        openGraph: {
            title,
            description,
            images: [{ url: "/assets/img/logo_social.png", width: 1200, height: 630, alt: "3D Parts" }],
        },
    };
};

export default async function ProductGroupPage(props: PageProps) {
    const { id } = await props.params;
    const group = await findGroup(decodeURIComponent(id));
    if (!group) notFound();
    return (
        <div className="w-full">
            <Container className="min-h-screen p-4 lg:px-8">
                <SaleProducts sectionId={group.id} />
            </Container>
        </div>
    );
}
