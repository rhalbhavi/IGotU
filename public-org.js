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
  renderContact("security", organization.contacts.security);
  renderContact("medical", organization.contacts.medical);
  renderContact("counselor", organization.contacts.counselor);
  organizationSection.hidden = false;
  document.title = `${organization.name} — IGotU`;
}

function renderContact(key, contact) {
  const card = document.querySelector(`#${key}-contact`);
  if (!card) return;
  if (!contact?.phone) {
    card.hidden = true;
    card.removeAttribute("href");
    return;
  }
  const phone = contact.phone.replace(/[^\d+]/g, "");
  card.href = `tel:${phone}`;
  document.querySelector(`#${key}-name`).textContent = contact.label;
  document.querySelector(`#${key}-description`).textContent =
    contact.description || `Call ${contact.label}.`;
  card.hidden = false;
}
