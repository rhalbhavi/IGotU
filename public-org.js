const pathMatch = window.location.pathname.match(/^\/support\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
const organizationSlug =
  pathMatch?.[1] || new URLSearchParams(window.location.search).get("org");
const organizationSection = document.querySelector("#organization-section");
const organizationName = document.querySelector("#organization-name");
const organizationStatus = document.querySelector("#organization-status");

if (organizationSlug && organizationSection && organizationName && organizationStatus) {
  loadOrganizationPage(organizationSlug);
  window.addEventListener("focus", () => loadOrganizationPage(organizationSlug));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") loadOrganizationPage(organizationSlug);
  });
  window.setInterval(() => {
    if (document.visibilityState === "visible") loadOrganizationPage(organizationSlug);
  }, 15000);
}

let organizationLoadInProgress = false;
async function loadOrganizationPage(slug) {
  if (organizationLoadInProgress) return;
  organizationLoadInProgress = true;
  try {
    const response = await fetch(`/api/organizations/${encodeURIComponent(slug)}`, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error || "This support page could not be loaded.");
      error.status = response.status;
      throw error;
    }
    renderOrganization(result.organization);
  } catch (error) {
    organizationSection.hidden = true;
    organizationName.hidden = true;
    if (error.status === 404) {
      document.querySelector(".contact-categories")?.setAttribute("hidden", "");
      const introTitle = document.querySelector("#intro-title");
      if (introTitle) introTitle.hidden = true;
      organizationStatus.textContent = "This support page is not available.";
      document.title = "Support Page Unavailable — IGotU";
    } else {
      organizationStatus.textContent = error.message;
    }
    organizationStatus.hidden = false;
  } finally {
    organizationLoadInProgress = false;
  }
}

function renderOrganization(organization) {
  document.querySelector(".contact-categories")?.removeAttribute("hidden");
  const introTitle = document.querySelector("#intro-title");
  if (introTitle) introTitle.hidden = false;
  const supportHeading = document.querySelector("#local-title");
  const supportDescription = document.querySelector("#organization-support-description");
  const contactContainer = document.querySelector("#organization-contacts");
  const typeLabels = {
    residential: ["RESIDENTIAL SUPPORT", "Contact your community security or emergency services."],
    campus: ["CAMPUS SUPPORT", "Contact your campus security or support services."],
    educational: ["EDUCATIONAL SUPPORT", "Contact your institution's support services."],
    public: ["LOCAL SUPPORT", "Contact the local support services listed here."]
  };
  const [heading, description] = typeLabels[organization.type] || typeLabels.public;

  organizationName.textContent = organization.name;
  organizationName.hidden = false;
  organizationStatus.textContent = "";
  organizationStatus.hidden = true;
  supportHeading.textContent = heading;
  supportDescription.textContent = description;
  contactContainer.replaceChildren();
  renderContacts("security", organization.contacts.security);
  renderContacts("medical", organization.contacts.medical);
  renderContacts("counselor", organization.contacts.counselor);
  organizationSection.hidden = false;
  document.title = `${organization.name} — IGotU`;
}

function renderContacts(key, value) {
  const contacts = (Array.isArray(value) ? value : value ? [value] : [])
    .filter((contact) => contact?.phone);
  if (contacts.length === 0) return;

  const icons = { security: "security", medical: "medical_services", counselor: "support_agent" };
  const groupLabels = {
    security: "Security contacts",
    medical: "Medical contacts",
    counselor: "Counsellor contacts"
  };
  const card = document.createElement("div");
  card.className = `support-card contact-bundle contact-${key}`;

  const primaryContact = contacts[0];
  const primaryPhone = primaryContact.phone.replace(/[^\d+]/g, "");
  const primaryLink = document.createElement("a");
  primaryLink.className = "contact-primary-link";
  primaryLink.href = `tel:${primaryPhone}`;
  primaryLink.setAttribute("aria-label", `Call primary ${key} contact, ${primaryContact.label || primaryContact.phone}`);
  card.append(primaryLink);

  const icon = document.createElement("span");
  const iconType = key === "medical" ? "helpline" : key === "counselor" ? "counselling" : "security";
  icon.className = `card-icon icon-${iconType} material-symbols-rounded`;
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = icons[key];

  const copy = document.createElement("span");
  copy.className = "card-copy contact-bundle-copy";
  const title = document.createElement("strong");
  title.textContent = groupLabels[key];
  const numberList = document.createElement("span");
  numberList.className = "contact-number-list";

  for (const contact of contacts) {
    const label = contact.label || "Support contact";
    const row = document.createElement("span");
    row.className = "contact-number-row";
    const person = document.createElement("span");
    person.className = "contact-person";
    const name = document.createElement("strong");
    name.textContent = label;
    person.append(name);
    if (contact.description) {
      const details = document.createElement("small");
      details.textContent = contact.description;
      person.append(details);
    }
    const phone = document.createElement("a");
    phone.className = "contact-number-link";
    phone.href = `tel:${contact.phone.replace(/[^\d+]/g, "")}`;
    phone.textContent = contact.phone;
    phone.setAttribute("aria-label", `Call ${label} at ${contact.phone}`);
    row.append(person, phone);
    numberList.append(row);
  }

  copy.append(title, numberList);
  const arrow = document.createElement("span");
  arrow.className = "card-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "›";
  card.append(icon, copy, arrow);
  document.querySelector("#organization-contacts").append(card);
}
