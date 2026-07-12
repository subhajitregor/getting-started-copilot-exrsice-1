document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.classList.remove("hidden");
    window.clearTimeout(showMessage.timeoutId);
    showMessage.timeoutId = window.setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function buildParticipantMarkup(name, participant) {
    return `
      <li>
        <span class="participant-email">${participant}</span>
        <button
          type="button"
          class="participant-remove"
          data-activity-name="${name}"
          data-participant-email="${participant}"
          aria-label="Remove ${participant} from ${name}"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </li>`;
  }

  function buildActivityCardMarkup(name, details) {
    const spotsLeft = details.max_participants - details.participants.length;
    const participantsMarkup =
      details.participants.length > 0
        ? `<ul class="participants-list">${details.participants
            .map((participant) => buildParticipantMarkup(name, participant))
            .join("")}</ul>`
        : '<p class="no-participants">No participants yet.</p>';

    return `
      <div class="activity-card" data-activity-name="${name}" data-max-participants="${details.max_participants}" data-participant-count="${details.participants.length}">
        <h4>${name}</h4>
        <p>${details.description}</p>
        <p><strong>Schedule:</strong> ${details.schedule}</p>
        <p class="availability" data-max-participants="${details.max_participants}" data-participant-count="${details.participants.length}"><strong>Availability:</strong> ${spotsLeft} spots left</p>
        <div class="participants-section">
          <h5>Participants</h5>
          ${participantsMarkup}
        </div>
      </div>`;
  }

  function updateActivityCard(activityName, participantEmail, action) {
    const activityCard = activitiesList.querySelector(`.activity-card[data-activity-name="${activityName}"]`);
    if (!activityCard) {
      return;
    }

    const maxParticipants = Number(activityCard.dataset.maxParticipants);
    let participantCount = Number(activityCard.dataset.participantCount);
    participantCount = action === "add" ? participantCount + 1 : Math.max(0, participantCount - 1);
    activityCard.dataset.participantCount = participantCount;

    const availabilityNode = activityCard.querySelector(".availability");
    if (availabilityNode) {
      availabilityNode.innerHTML = `<strong>Availability:</strong> ${Math.max(0, maxParticipants - participantCount)} spots left`;
    }

    const participantsSection = activityCard.querySelector(".participants-section");
    const participantsList = activityCard.querySelector(".participants-list");
    const noParticipants = activityCard.querySelector(".no-participants");

    if (action === "add") {
      if (noParticipants) {
        noParticipants.remove();
      }

      if (!participantsList) {
        const newList = document.createElement("ul");
        newList.className = "participants-list";
        participantsSection.appendChild(newList);
      }

      const list = activityCard.querySelector(".participants-list");
      list.insertAdjacentHTML("beforeend", buildParticipantMarkup(activityName, participantEmail));
    } else if (participantsList) {
      const participantItem = participantsList.querySelector(
        `.participant-remove[data-participant-email="${participantEmail}"]`
      )?.closest("li");

      if (participantItem) {
        participantItem.remove();
      }

      if (participantsList.children.length === 0) {
        participantsSection.querySelector(".participants-list").remove();
        participantsSection.insertAdjacentHTML("beforeend", '<p class="no-participants">No participants yet.</p>');
      }
    }
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        activitiesList.insertAdjacentHTML("beforeend", buildActivityCardMarkup(name, details));

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".participant-remove");
    if (!removeButton) {
      return;
    }

    const activityName = removeButton.dataset.activityName;
    const participantEmail = removeButton.dataset.participantEmail;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activityName)}/participants/${encodeURIComponent(participantEmail)}`,
        {
          method: "DELETE",
        }
      );
      const result = await response.json();

      if (response.ok) {
        updateActivityCard(activityName, participantEmail, "remove");
        showMessage(result.message, "success");
        await fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to remove participant. Please try again.", "error");
      console.error("Error removing participant:", error);
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        updateActivityCard(activity, email, "add");
        showMessage(result.message, "success");
        signupForm.reset();
        await fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
