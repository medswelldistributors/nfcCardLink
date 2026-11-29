"use client";
// legacy/index.js: copy the name, tell the user, then open the dialer.
import { Icon } from "@/components/ui/Icon";

export function AddContactButton() {
  const onClick = async () => {
    const nameToCopy = "Medswell Distributor";
    const phoneNumber = "tel:+919904685222";

    // Step 1: Try to copy the name to the clipboard
    try {
      await navigator.clipboard.writeText(nameToCopy);
      alert(`'${nameToCopy}' copied to clipboard. The dialer will now open.`);
    } catch (err) {
      console.error("Failed to copy text: ", err);
      alert("Could not copy name. Opening the dialer.");
    }

    // Step 2: Open the phone's dialer
    window.location.href = phoneNumber;
  };

  return (
    <button id="save-contact-btn" className="btn-custom btn-primary" onClick={onClick}>
      <Icon name="user-plus" /> Add to Contact
    </button>
  );
}
