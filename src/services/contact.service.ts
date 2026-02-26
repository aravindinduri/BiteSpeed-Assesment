import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface IdentifyResponse {
    contact: {
        primaryContactId: number;
        emails: string[];
        phoneNumbers: string[];
        secondaryContactIds: number[];
    };
}

export async function identifyContact(
    email: string | null,
    phoneNumber: string | null
): Promise<IdentifyResponse> {
    const whereConditions: any[] = [];
    if (email) whereConditions.push({ email });
    if (phoneNumber) whereConditions.push({ phoneNumber });

    const matchingContacts = await prisma.contact.findMany({
        where: {
            OR: whereConditions,
            deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
    });

    if (matchingContacts.length === 0) {
        const newContact = await prisma.contact.create({
            data: {
                email,
                phoneNumber,
                linkPrecedence: "primary",
            },
        });

        return {
            contact: {
                primaryContactId: newContact.id,
                emails: email ? [email] : [],
                phoneNumbers: phoneNumber ? [phoneNumber] : [],
                secondaryContactIds: [],
            },
        };
    }

    // Collect all unique primary IDs (either the contact itself, or the linkedId)
    const primaryIds = new Set<number>();
    for (const c of matchingContacts) {
        if (c.linkPrecedence === "primary") {
            primaryIds.add(c.id);
        } else if (c.linkedId) {
            primaryIds.add(c.linkedId);
        }
    }

    const primaryContacts = await prisma.contact.findMany({
        where: {
            id: { in: Array.from(primaryIds) },
            deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
    });

    // The oldest primary becomes THE primary
    const truePrimary = primaryContacts[0];

    if (primaryContacts.length > 1) {
        const otherPrimaries = primaryContacts.slice(1);
        const otherPrimaryIds = otherPrimaries.map((c) => c.id);

        // Convert the newer primaries to secondary under the oldest primary
        await prisma.contact.updateMany({
            where: { id: { in: otherPrimaryIds } },
            data: {
                linkedId: truePrimary.id,
                linkPrecedence: "secondary",
                updatedAt: new Date(),
            },
        });

        // Also re-link any secondaries that were under the newer primaries
        await prisma.contact.updateMany({
            where: {
                linkedId: { in: otherPrimaryIds },
                deletedAt: null,
            },
            data: {
                linkedId: truePrimary.id,
                updatedAt: new Date(),
            },
        });
    }

    // (incoming request has new info not yet in any linked contact)
    const allLinkedContacts = await prisma.contact.findMany({
        where: {
            OR: [{ id: truePrimary.id }, { linkedId: truePrimary.id }],
            deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
    });

    const existingEmails = new Set(
        allLinkedContacts.map((c) => c.email).filter(Boolean)
    );
    const existingPhones = new Set(
        allLinkedContacts.map((c) => c.phoneNumber).filter(Boolean)
    );

    const hasNewEmail = email && !existingEmails.has(email);
    const hasNewPhone = phoneNumber && !existingPhones.has(phoneNumber);

    if (hasNewEmail || hasNewPhone) {
        await prisma.contact.create({
            data: {
                email,
                phoneNumber,
                linkedId: truePrimary.id,
                linkPrecedence: "secondary",
            },
        });
    }

    // Re-fetch all contacts to get the final state
    const finalContacts = await prisma.contact.findMany({
        where: {
            OR: [{ id: truePrimary.id }, { linkedId: truePrimary.id }],
            deletedAt: null,
        },
        orderBy: { createdAt: "asc" },
    });

    const emails: string[] = [];
    const phoneNumbers: string[] = [];
    const secondaryContactIds: number[] = [];

    for (const c of finalContacts) {
        if (c.email && !emails.includes(c.email)) {
            emails.push(c.email);
        }
        if (c.phoneNumber && !phoneNumbers.includes(c.phoneNumber)) {
            phoneNumbers.push(c.phoneNumber);
        }
        if (c.linkPrecedence === "secondary") {
            secondaryContactIds.push(c.id);
        }
    }

    return {
        contact: {
            primaryContactId: truePrimary.id,
            emails,
            phoneNumbers,
            secondaryContactIds,
        },
    };
}
