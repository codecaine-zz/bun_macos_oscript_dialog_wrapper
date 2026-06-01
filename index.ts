import * as mac from "./dialogs";

async function runDemo() {
  console.clear();
  console.log("🚀 Starting macOS Native UI Showcase...\n");

  // ==========================================================
  // 1. AUDITORY & BANNER (Background execution)
  // ==========================================================
  console.log("--> 1 & 2: Triggering Say & Notify...");
  await mac.notify("Demo Initialized", {
    title: "Bun Shell",
    subtitle: "Running full suite...",
    soundName: "Hero"
  });
  // We won't await 'say' so it talks while the next dialog appears
  mac.say("Welcome to the Bun macOS UI showcase.", { voice: "Daniel", rate: 190 });

  // ==========================================================
  // 3. STANDARD ALERT
  // ==========================================================
  console.log("--> 3: Showing Alert...");
  const alertRes = await mac.alert("Initialize Setup System?", {
    message: "This will demonstrate every available native UI component.",
    type: "informational",
    buttons: ["Cancel", "Let's Go"],
    defaultButton: "Let's Go"
  });
  console.log("Alert result:", alertRes);
  if (!alertRes) return console.log("Demo aborted by user.");

  // ==========================================================
  // 4. SECURE PASSWORD PROMPT
  // ==========================================================
  console.log("\n--> 4: Showing Secure Text Dialog...");
  const passRes = await mac.dialog("Enter a master passcode:", {
    defaultAnswer: "",
    hiddenAnswer: true,
    buttons: ["Skip", "Save"],
    defaultButton: "Save",
    icon: "caution"
  });
  console.log("Secure Dialog result:", passRes);

  // ==========================================================
  // 5. MULTILINE TEXTAREA
  // ==========================================================
  console.log("\n--> 5: Showing Multiline Dialog...");
  const multiRes = await mac.multilineDialog("Paste your RSA public key or setup notes below:", {
    lines: 5,
    buttons: ["Clear", "Submit"]
  });
  console.log("Multiline result:\n", multiRes?.text || "Canceled");

  // ==========================================================
  // 6. RADIO BUTTONS (Single Selection List)
  // ==========================================================
  console.log("\n--> 6: Showing Radio List...");
  const radioRes = await mac.chooseFromList(["Development", "Staging", "Production"], {
    title: "Environment",
    prompt: "Select ONE target environment:",
    defaultItems: ["Development"],
    multipleSelectionsAllowed: false
  });
  console.log("Radio result:", radioRes);

  // ==========================================================
  // 7. CHECKBOXES (Multiple Selection List)
  // ==========================================================
  console.log("\n--> 7: Showing Checkbox List...");
  const checkRes = await mac.chooseFromList(["Docker", "Redis", "Postgres", "Nginx"], {
    title: "Dependencies",
    prompt: "Hold ⌘ to select multiple services to spin up:",
    multipleSelectionsAllowed: true
  });
  console.log("Checkbox result:", checkRes);

  // ==========================================================
  // 8. FILE PICKER
  // ==========================================================
  console.log("\n--> 8: Showing File Picker...");
  const fileRes = await mac.chooseFile({
    prompt: "Select a configuration file (.json or .yaml):",
    multipleSelectionsAllowed: false
  });
  console.log("File Picker result:", fileRes);

  // ==========================================================
  // 9. FOLDER PICKER
  // ==========================================================
  console.log("\n--> 9: Showing Folder Picker...");
  const folderRes = await mac.chooseFolder({
    prompt: "Select the output build directory:",
  });
  console.log("Folder Picker result:", folderRes);

  // ==========================================================
  // 10. SAVE AS DIALOG
  // ==========================================================
  console.log("\n--> 10: Showing Save-As Dialog...");
  const saveRes = await mac.chooseFileName({
    prompt: "Where should we save the final log?",
    defaultName: "build-output.log"
  });
  console.log("Save-As result:", saveRes);

  // ==========================================================
  // 11. APPLICATION PICKER
  // ==========================================================
  console.log("\n--> 11: Showing App Picker...");
  const appRes = await mac.chooseApplication({
    prompt: "Select your preferred code editor:"
  });
  console.log("App Picker result:", appRes);

// ==========================================================
  // 12. NETWORK / URL PICKER
  // ==========================================================
  console.log("\n--> 12: Showing URL Picker...");
  
  // We remove the 'showing' parameter to prevent macOS from 
  // triggering the buggy Bonjour network scanner.
  const urlRes = await mac.chooseUrl({});
  
  console.log("URL Picker result:", urlRes);

  // ==========================================================
  // 13. COLOR PICKER
  // ==========================================================
  console.log("\n--> 13: Showing Color Picker...");
  const colorRes = await mac.chooseColor([255, 0, 0]); // Default Red
  console.log("Color Picker result (RGB):", colorRes);

  // ==========================================================
  // 14. TIMED EPHEMERAL DIALOG
  // ==========================================================
  console.log("\n--> 14: Showing Timed Dialog...");
  const timedRes = await mac.timedDialog("Setup complete. Self-destructing in 3 seconds...", {
    timeoutSeconds: 3,
    buttons: ["Wait!", "OK"],
    defaultButton: "OK"
  });
  console.log("Timed Dialog result:", timedRes);

  // ==========================================================
  // 15. TOUCH ID / SUDO PROMPT
  // ==========================================================
  console.log("\n--> 15: Showing Admin Privilege Prompt...");
  const adminRes = await mac.promptAdmin("Finalize system configurations with elevated privileges?");
  console.log("Admin Prompt result:", adminRes ? "Authenticated ✅" : "Failed/Canceled ❌");

  console.log("\n🎉 Demo Complete!");
}

runDemo().catch(console.error);