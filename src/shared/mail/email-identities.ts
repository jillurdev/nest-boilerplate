import { configs } from "@/config";

export type MailIdentity = "DEFAULT" | "SECURITY" | "SUPPORT" | "SYSTEM";

export interface MailSender {
	name: string;
	email: string;
}

/**
 * Different "from" identities on the same domain (noreply@, security@, support@ ...),
 * all derived from MAIL_FROM. Gmail can only send as the logged-in account, so
 * there every identity keeps its display name but uses the one real address.
 */
export function resolveIdentity(
	identity: MailIdentity = "DEFAULT",
): MailSender {
	const { fromName, fromEmail, provider } = configs.mail;
	const domain = fromEmail.split("@")[1];
	const canUseAliases = provider !== "gmail" && Boolean(domain);

	const alias = (localPart: string) =>
		canUseAliases ? `${localPart}@${domain}` : fromEmail;

	switch (identity) {
		case "SECURITY":
			return { name: `${fromName} Security`, email: alias("security") };
		case "SUPPORT":
			return { name: `${fromName} Support`, email: alias("support") };
		case "SYSTEM":
			return { name: `${fromName} System`, email: alias("system") };
		default:
			return { name: fromName, email: fromEmail };
	}
}
