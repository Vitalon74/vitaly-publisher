(function () {
  const presetSelect = document.getElementById("presetSelect");
  const videoFile = document.getElementById("videoFile");
  const videoMetaBadge = document.getElementById("videoMetaBadge");
  const previewBox = document.getElementById("previewBox");
  const captionInput = document.getElementById("captionInput");
  const charCount = document.getElementById("charCount");
  const hashtagCount = document.getElementById("hashtagCount");
  const privacySelect = document.getElementById("privacySelect");
  const privacyNotice = document.getElementById("privacyNotice");
  const allowComment = document.getElementById("allowComment");
  const allowDuet = document.getElementById("allowDuet");
  const allowStitch = document.getElementById("allowStitch");
  const commercialToggle = document.getElementById("commercialToggle");
  const commercialOptions = document.getElementById("commercialOptions");
  const yourBrand = document.getElementById("yourBrand");
  const brandedContent = document.getElementById("brandedContent");
  const commercialPrompt = document.getElementById("commercialPrompt");
  const consentCheck = document.getElementById("consentCheck");
  const consentText = document.getElementById("consentText");
  const validateBtn = document.getElementById("validateBtn");
  const exportBtn = document.getElementById("exportBtn");
  const validationResult = document.getElementById("validationResult");
  const payloadPreview = document.getElementById("payloadPreview");
  const pillPrivacy = document.getElementById("pillPrivacy");
  const pillDisclosure = document.getElementById("pillDisclosure");

  const PRESETS = {
    ifs: {
      caption: "Stop fighting your inner critic. In IFS therapy, that harsh voice is a protective part trying to keep you safe from pain. What happens when you listen to it with curiosity?\n#psychology #ifs #selfawareness #therapy",
      privacy: "PUBLIC_TO_EVERYONE",
      comment: true,
      duet: false,
      stitch: false,
      commercial: false,
      yourBrand: false,
      brandedContent: false
    },
    boundaries: {
      caption: "Holding your anger inside is not acceptance. Notice what changes in a relationship when you name a boundary calmly instead of going silent.\n#psychology #relationships #boundaries #emotions",
      privacy: "PUBLIC_TO_EVERYONE",
      comment: true,
      duet: true,
      stitch: false,
      commercial: false,
      yourBrand: false,
      brandedContent: false
    },
    branded: {
      caption: "Behind the scenes of our educational group workshop on emotional literacy and nervous system regulation.\n#psychology #workshop #education #mentalhealth",
      privacy: "PUBLIC_TO_EVERYONE",
      comment: true,
      duet: false,
      stitch: false,
      commercial: true,
      yourBrand: true,
      brandedContent: false
    }
  };

  let currentVideoInfo = null;
  let currentObjectUrl = null;

  function buildPayload() {
    const caption = captionInput.value.trim();
    const privacy = privacySelect.value || null;
    const isCommercial = commercialToggle.checked;
    const payload = {
      post_info: {
        title: caption,
        privacy_level: privacy,
        disable_comment: !allowComment.checked,
        disable_duet: !allowDuet.checked,
        disable_stitch: !allowStitch.checked,
        brand_organic_toggle: isCommercial && yourBrand.checked,
        brand_content_toggle: isCommercial && brandedContent.checked
      },
      source_info: {
        source: "FILE_UPLOAD",
        video_filename: currentVideoInfo ? currentVideoInfo.name : "selected-video.mp4",
        video_size_bytes: currentVideoInfo ? currentVideoInfo.size : 0
      }
    };
    return payload;
  }

  function updateUI() {
    const text = captionInput.value;
    charCount.textContent = text.length + " / 2200 chars";
    const tags = text.match(/#[\p{L}\p{N}_]+/gu) || [];
    hashtagCount.textContent = "Hashtags: " + tags.length;

    const isCommercial = commercialToggle.checked;
    commercialOptions.style.display = isCommercial ? "block" : "none";

    // Branded content cannot be SELF_ONLY per TikTok UX guidelines
    const selfOption = privacySelect.querySelector('option[value="SELF_ONLY"]');
    if (isCommercial && brandedContent.checked) {
      selfOption.disabled = true;
      if (privacySelect.value === "SELF_ONLY") {
        privacySelect.value = "";
      }
      privacyNotice.innerHTML = '<span style="color:var(--warn);">Branded content visibility cannot be set to private ("Only me").</span>';
    } else {
      selfOption.disabled = false;
      privacyNotice.innerHTML = '<span>Creator must explicitly choose a privacy level before posting.</span>';
    }

    if (isCommercial && (yourBrand.checked || brandedContent.checked)) {
      commercialPrompt.style.display = "block";
      if (brandedContent.checked) {
        commercialPrompt.textContent = 'Your video will be labeled as "Paid partnership".';
        pillDisclosure.textContent = "Disclosure: Paid partnership";
        consentText.innerHTML = 'By posting, you agree to TikTok\'s <a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener">Branded Content Policy</a> and <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.';
      } else {
        commercialPrompt.textContent = 'Your video will be labeled as "Promotional content".';
        pillDisclosure.textContent = "Disclosure: Promotional content";
        consentText.innerHTML = 'By posting, you agree to TikTok\'s <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.';
      }
    } else {
      commercialPrompt.style.display = "none";
      pillDisclosure.textContent = isCommercial ? "Disclosure: Select sub-option" : "Disclosure: Standard";
      consentText.innerHTML = 'By posting, you agree to TikTok\'s <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.';
    }

    const privacyLabels = {
      "": "Not selected",
      PUBLIC_TO_EVERYONE: "Everyone",
      MUTUAL_FOLLOW_FRIENDS: "Friends",
      SELF_ONLY: "Only me"
    };
    pillPrivacy.textContent = "Privacy: " + (privacyLabels[privacySelect.value] || "Not selected");
    payloadPreview.textContent = JSON.stringify(buildPayload(), null, 2);
  }

  presetSelect.addEventListener("change", function () {
    const p = PRESETS[this.value];
    if (!p) return;
    captionInput.value = p.caption;
    privacySelect.value = p.privacy;
    allowComment.checked = p.comment;
    allowDuet.checked = p.duet;
    allowStitch.checked = p.stitch;
    commercialToggle.checked = p.commercial;
    yourBrand.checked = p.yourBrand;
    brandedContent.checked = p.brandedContent;
    validationResult.innerHTML = "";
    updateUI();
  });

  videoFile.addEventListener("change", function () {
    const file = this.files && this.files[0];
    if (!file) return;
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(file);
    currentVideoInfo = { name: file.name, size: file.size };

    const video = document.createElement("video");
    video.controls = true;
    video.src = currentObjectUrl;
    video.addEventListener("loadedmetadata", function () {
      const dur = Math.round(video.duration);
      const mb = (file.size / 1048576).toFixed(1);
      videoMetaBadge.textContent = file.name + " (" + mb + " MB, " + dur + "s, " + video.videoWidth + "x" + video.videoHeight + ")";
      currentVideoInfo.duration = dur;
      updateUI();
    });
    previewBox.innerHTML = "";
    previewBox.appendChild(video);
    updateUI();
  });

  [captionInput, privacySelect, allowComment, allowDuet, allowStitch, commercialToggle, yourBrand, brandedContent, consentCheck].forEach(function (el) {
    el.addEventListener("input", updateUI);
    el.addEventListener("change", updateUI);
  });

  validateBtn.addEventListener("click", function () {
    const errors = [];
    if (!captionInput.value.trim()) errors.push("Caption is empty.");
    if (!privacySelect.value) errors.push("Please select a privacy level (no default is pre-selected).");
    if (commercialToggle.checked && !yourBrand.checked && !brandedContent.checked) {
      errors.push("Commercial content disclosure is enabled: choose 'Your brand', 'Branded content', or both.");
    }
    if (commercialToggle.checked && brandedContent.checked && privacySelect.value === "SELF_ONLY") {
      errors.push("Branded content cannot be published as private ('Only me').");
    }
    if (!consentCheck.checked) {
      errors.push("Please confirm TikTok's Music Usage / Branded Content policy before publishing.");
    }

    if (errors.length) {
      validationResult.innerHTML = '<div class="alert alert-err"><strong>Validation issues:</strong><ul style="margin:6px 0 0; padding-left:18px;">' +
        errors.map(function (e) { return "<li>" + e + "</li>"; }).join("") + "</ul></div>";
    } else {
      validationResult.innerHTML = '<div class="alert alert-ok"><strong>All TikTok Direct Post UX checks passed.</strong> Payload is ready for export to the local Vitaly Publisher desktop workstation.</div>';
    }
  });

  exportBtn.addEventListener("click", function () {
    const blob = new Blob([JSON.stringify(buildPayload(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vitaly-publisher-post-payload.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  updateUI();
})();
