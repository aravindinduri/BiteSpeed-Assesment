import { Request, Response } from "express";
import { identifyContact } from "../services/contact.service";

export async function identifyRoute(req: Request, res: Response): Promise<void> {
    try {
        const { email, phoneNumber } = req.body;

        if (!email && !phoneNumber) {
            res.status(400).json({
                error: "At least one of email or phoneNumber must be provided",
            });
            return;
        }

        const normalizedPhone = phoneNumber != null ? String(phoneNumber) : null;
        const normalizedEmail = email || null;

        const result = await identifyContact(normalizedEmail, normalizedPhone);
        res.status(200).json(result);
    } catch (error) {
        console.error("Error in /identify:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}
