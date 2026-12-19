// Normal public email syntax (dot-atom local part and DNS domain).
export function isRegistrationEmail(value: string): boolean {
  const email = value.trim()
  return email.length <= 254 && email.indexOf('@') <= 64 && /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.(?:[A-Za-z](?:[A-Za-z-]{0,61}[A-Za-z])|[xX][nN]--[A-Za-z0-9](?:[A-Za-z0-9-]{0,57}[A-Za-z0-9])?)$/.test(email)
}
