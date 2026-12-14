import Container from "@/components/common/container/Container";
import SaleProducts from "@/components/pages/shop/sale/SaleProducts";
import PageBanner from "@/components/common/page-banner/PageBanner";
import { Metadata } from "next";

type PageProps = {
    params: Promise<{ id: string }>;
};

// Made on every visit from fresh shop data (services/setup.ts), so a change
// in the admin shows at once.

export const generateMetadata = async (props: PageProps): Promise<Metadata> => {
    const params = await props.params;
    const id = params?.id;
    return {
        title: `Akcija ${id ? `#${id} ` : ""}— 3D Parts`,
        description:
            "Pregled proizvoda na akciji. Sortirajte, filtrirajte i otkrijte popuste.",
        openGraph: {
            title: "Akcija — 3D Parts",
            description:
                "Pregled proizvoda na akciji. Sortirajte, filtrirajte i otkrijte popuste.",
            images: [
                {
                    url: "/assets/img/logo_social.png",
                    width: 1200,
                    height: 630,
                    alt: "3D Parts",
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: "Akcija — 3D Parts",
            description:
                "Pregled proizvoda na akciji. Sortirajte, filtrirajte i otkrijte popuste.",
            images: ["/assets/img/logo_social.png"],
        },
    };
};

export default async function SaleByIdPage() {
    return (
        <div className="w-full">
            <Container className="min-h-screen p-4 lg:px-8">
                <PageBanner page="sale" />
                <SaleProducts />
            </Container>
        </div>
    );
}
