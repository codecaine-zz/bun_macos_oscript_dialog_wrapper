/**
 * Utility function to cleanly escape text parameters for AppleScript strings.
 */
function escape(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/**
 * Executes AppleScript securely via Bun.spawn stdin to prevent execution injection.
 */
async function runAppleScript(script: string): Promise<string> {
  const proc = Bun.spawn(["osascript"], {
    stdin: new TextEncoder().encode(script),
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr] = await Promise.all([
    proc.stdout.text(),
    proc.stderr.text(),
  ]);

  await proc.exited;

  if (stderr.trim()) {
    throw new Error(`AppleScript Error: ${stderr.trim()}`);
  }

  return stdout.trim();
}

// ============================================================================
// 1. DISPLAY ALERT
// ============================================================================
export interface AlertOptions {
  message?: string;
  type?: "informational" | "critical" | "warning";
  buttons?: string[];
  defaultButton?: string;
  cancelButton?: string;
}

export async function alert(title: string, options: AlertOptions = {}): Promise<string | null> {
  const msgOpt = options.message ? `message "${escape(options.message)}"` : "";
  const typeOpt = options.type ? `as ${options.type}` : "";
  const buttonsOpt = options.buttons ? `buttons {${options.buttons.map(b => `"${escape(b)}"`).join(", ")}}` : "";
  const defaultOpt = options.defaultButton ? `default button "${escape(options.defaultButton)}"` : "";
  const cancelOpt = options.cancelButton ? `cancel button "${escape(options.cancelButton)}"` : "";

  const script = `
    try
      set res to display alert "${escape(title)}" ${msgOpt} ${typeOpt} ${buttonsOpt} ${defaultOpt} ${cancelOpt}
      return "SUCCESS:" & button returned of res
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  return out === "CANCELED" ? null : out.replace(/^SUCCESS:/, "");
}

// ============================================================================
// 2. DISPLAY DIALOG (Text Prompt)
// ============================================================================
export interface DialogOptions {
  defaultAnswer?: string;
  hiddenAnswer?: boolean;
  buttons?: string[];
  defaultButton?: string;
  cancelButton?: string;
  icon?: "stop" | "note" | "caution" | string; // Built-in text or POSIX path to an .icns
}

export interface DialogResult {
  button: string;
  text?: string;
}

export async function dialog(message: string, options: DialogOptions = {}): Promise<DialogResult | null> {
  const defAnsOpt = options.defaultAnswer !== undefined ? `default answer "${escape(options.defaultAnswer)}"` : "";
  const hiddenOpt = options.hiddenAnswer ? "with hidden answer" : "";
  const buttonsOpt = options.buttons ? `buttons {${options.buttons.map(b => `"${escape(b)}"`).join(", ")}}` : "";
  const defaultOpt = options.defaultButton ? `default button "${escape(options.defaultButton)}"` : "";
  const cancelOpt = options.cancelButton ? `cancel button "${escape(options.cancelButton)}"` : "";
  
  let iconOpt = "";
  if (options.icon) {
    if (["stop", "note", "caution"].includes(options.icon)) {
      iconOpt = `with icon ${options.icon}`;
    } else {
      iconOpt = `with icon POSIX file "${escape(options.icon)}"`;
    }
  }

  const script = `
    try
      set res to display dialog "${escape(message)}" ${defAnsOpt} ${hiddenOpt} ${buttonsOpt} ${defaultOpt} ${cancelOpt} ${iconOpt}
      ${options.defaultAnswer !== undefined 
        ? 'return "SUCCESS:" & button returned of res & "|||" & text returned of res' 
        : 'return "SUCCESS:" & button returned of res'}
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  
  const cleanOut = out.replace(/^SUCCESS:/, "");
  if (options.defaultAnswer !== undefined) {
    const [button = "", text] = cleanOut.split("|||");
    return { button, text };
  }
  return { button: cleanOut };
}

// ============================================================================
// 3. CHOOSE FROM LIST
// ============================================================================
export interface ChooseFromListOptions {
  title?: string;
  prompt?: string;
  defaultItems?: string[];
  okButtonName?: string;
  cancelButtonName?: string;
  multipleSelectionsAllowed?: boolean;
  emptySelectionAllowed?: boolean;
}

export async function chooseFromList(items: string[], options: ChooseFromListOptions = {}): Promise<string[] | null> {
  const titleOpt = options.title ? `with title "${escape(options.title)}"` : "";
  const promptOpt = options.prompt ? `with prompt "${escape(options.prompt)}"` : "";
  const defOpt = options.defaultItems ? `default items {${options.defaultItems.map(i => `"${escape(i)}"`).join(", ")}}` : "";
  const okOpt = options.okButtonName ? `OK button name "${escape(options.okButtonName)}"` : "";
  const cancelOpt = options.cancelButtonName ? `cancel button name "${escape(options.cancelButtonName)}"` : "";
  const multOpt = options.multipleSelectionsAllowed ? "with multiple selections allowed" : "";
  const emptyOpt = options.emptySelectionAllowed ? "with empty selection allowed" : "";

  const script = `
    try
      set res to choose from list {${items.map(i => `"${escape(i)}"`).join(", ")}} ${titleOpt} ${promptOpt} ${defOpt} ${okOpt} ${cancelOpt} ${multOpt} ${emptyOpt}
      if res is false then
        return "CANCELED"
      else
        set OldDelims to AppleScript's text item delimiters
        set AppleScript's text item delimiters to "|||"
        set resString to res as string
        set AppleScript's text item delimiters to OldDelims
        return "SUCCESS:" & resString
      end if
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  return out.replace(/^SUCCESS:/, "").split("|||");
}

// ============================================================================
// 4. CHOOSE FILE
// ============================================================================
export interface ChooseFileOptions {
  prompt?: string;
  ofType?: string[]; 
  defaultLocation?: string; 
  showingPackageContents?: boolean;
  invisibles?: boolean;
  multipleSelectionsAllowed?: boolean;
}

export async function chooseFile(options: ChooseFileOptions & { multipleSelectionsAllowed: true }): Promise<string[] | null>;
export async function chooseFile(options?: ChooseFileOptions & { multipleSelectionsAllowed?: false }): Promise<string | null>;
export async function chooseFile(options: ChooseFileOptions = {}): Promise<string | string[] | null> {
  const promptOpt = options.prompt ? `with prompt "${escape(options.prompt)}"` : "";
  const typeOpt = options.ofType ? `of type {${options.ofType.map(t => `"${escape(t)}"`).join(", ")}}` : "";
  const locOpt = options.defaultLocation ? `default location POSIX file "${escape(options.defaultLocation)}"` : "";
  const pkgOpt = options.showingPackageContents ? "showing package contents true" : "";
  const invOpt = options.invisibles ? "with invisibles" : "without invisibles";
  const multOpt = options.multipleSelectionsAllowed ? "with multiple selections allowed" : "";

  const script = `
    try
      set res to choose file ${promptOpt} ${typeOpt} ${locOpt} ${pkgOpt} ${invOpt} ${multOpt}
      if ${options.multipleSelectionsAllowed ? "true" : "false"} then
        set pathList to {}
        repeat with i in res
          set end of pathList to POSIX path of i
        end repeat
        set OldDelims to AppleScript's text item delimiters
        set AppleScript's text item delimiters to "|||"
        set resString to pathList as string
        set AppleScript's text item delimiters to OldDelims
        return "SUCCESS:" & resString
      else
        return "SUCCESS:" & POSIX path of res
      end if
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  const clean = out.replace(/^SUCCESS:/, "");
  return options.multipleSelectionsAllowed ? clean.split("|||") : clean;
}

// ============================================================================
// 5. CHOOSE FOLDER
// ============================================================================
export interface ChooseFolderOptions {
  prompt?: string;
  defaultLocation?: string; 
  showingPackageContents?: boolean;
  invisibles?: boolean;
  multipleSelectionsAllowed?: boolean;
}

export async function chooseFolder(options: ChooseFolderOptions & { multipleSelectionsAllowed: true }): Promise<string[] | null>;
export async function chooseFolder(options?: ChooseFolderOptions & { multipleSelectionsAllowed?: false }): Promise<string | null>;
export async function chooseFolder(options: ChooseFolderOptions = {}): Promise<string | string[] | null> {
  const promptOpt = options.prompt ? `with prompt "${escape(options.prompt)}"` : "";
  const locOpt = options.defaultLocation ? `default location POSIX file "${escape(options.defaultLocation)}"` : "";
  const pkgOpt = options.showingPackageContents ? "showing package contents true" : "";
  const invOpt = options.invisibles ? "with invisibles" : "without invisibles";
  const multOpt = options.multipleSelectionsAllowed ? "with multiple selections allowed" : "";

  const script = `
    try
      set res to choose folder ${promptOpt} ${locOpt} ${pkgOpt} ${invOpt} ${multOpt}
      if ${options.multipleSelectionsAllowed ? "true" : "false"} then
        set pathList to {}
        repeat with i in res
          set end of pathList to POSIX path of i
        end repeat
        set OldDelims to AppleScript's text item delimiters
        set AppleScript's text item delimiters to "|||"
        set resString to pathList as string
        set AppleScript's text item delimiters to OldDelims
        return "SUCCESS:" & resString
      else
        return "SUCCESS:" & POSIX path of res
      end if
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  const clean = out.replace(/^SUCCESS:/, "");
  return options.multipleSelectionsAllowed ? clean.split("|||") : clean;
}

// ============================================================================
// 6. CHOOSE FILE NAME (Save File Dialog)
// ============================================================================
export interface ChooseFileNameOptions {
  prompt?: string;
  defaultName?: string;
  defaultLocation?: string;
}

export async function chooseFileName(options: ChooseFileNameOptions = {}): Promise<string | null> {
  const promptOpt = options.prompt ? `with prompt "${escape(options.prompt)}"` : "";
  const nameOpt = options.defaultName ? `default name "${escape(options.defaultName)}"` : "";
  const locOpt = options.defaultLocation ? `default location POSIX file "${escape(options.defaultLocation)}"` : "";

  const script = `
    try
      set res to choose file name ${promptOpt} ${nameOpt} ${locOpt}
      return "SUCCESS:" & POSIX path of res
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  return out === "CANCELED" ? null : out.replace(/^SUCCESS:/, "");
}

// ============================================================================
// 7. CHOOSE COLOR
// ============================================================================
export async function chooseColor(defaultColor?: [number, number, number]): Promise<[number, number, number] | null> {
  const r = Math.round((defaultColor?.[0] ?? 255) * 257);
  const g = Math.round((defaultColor?.[1] ?? 255) * 257);
  const b = Math.round((defaultColor?.[2] ?? 255) * 257);

  const script = `
    try
      set res to choose color default color {${r}, ${g}, ${b}}
      return "SUCCESS:" & (item 1 of res as string) & "," & (item 2 of res as string) & "," & (item 3 of res as string)
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  
  const [r16 = 0, g16 = 0, b16 = 0] = out.replace(/^SUCCESS:/, "").split(",").map(Number);
  return [Math.round(r16 / 257), Math.round(g16 / 257), Math.round(b16 / 257)];
}

// ============================================================================
// 8. DISPLAY NOTIFICATION (Asynchronous Banner)
// ============================================================================
export interface NotifyOptions {
  title?: string;
  subtitle?: string;
  soundName?: string; 
}

export async function notify(text: string, options: NotifyOptions = {}): Promise<void> {
  const titleOpt = options.title ? `with title "${escape(options.title)}"` : "";
  const subOpt = options.subtitle ? `subtitle "${escape(options.subtitle)}"` : "";
  const soundOpt = options.soundName ? `sound name "${escape(options.soundName)}"` : "";

  const script = `display notification "${escape(text)}" ${titleOpt} ${subOpt} ${soundOpt}`;
  await runAppleScript(script);
}

// ============================================================================
// 9. MULTILINE DIALOG (Textarea Prompt Trick)
// ============================================================================
export interface MultilineDialogOptions {
  lines?: number; 
  buttons?: string[];
  defaultButton?: string;
  cancelButton?: string;
}

export async function multilineDialog(message: string, options: MultilineDialogOptions = {}): Promise<DialogResult | null> {
  const lineCount = options.lines ?? 7;
  const textareaSpacer = "\\n".repeat(lineCount);

  const buttonsOpt = options.buttons ? `buttons {${options.buttons.map(b => `"${escape(b)}"`).join(", ")}}` : "";
  const defaultOpt = options.defaultButton ? `default button "${escape(options.defaultButton)}"` : "";
  const cancelOpt = options.cancelButton ? `cancel button "${escape(options.cancelButton)}"` : "";

  const script = `
    try
      set res to display dialog "${escape(message)}" default answer "${textareaSpacer}" ${buttonsOpt} ${defaultOpt} ${cancelOpt}
      return "SUCCESS:" & button returned of res & "|||" & text returned of res
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;
  
  const cleanOut = out.replace(/^SUCCESS:/, "");
  const [button = "", text] = cleanOut.split("|||");
  
  const cleanedText = text ? text.replace(/^\n+|\n+$/g, '') : "";

  return { button, text: cleanedText };
}

// ============================================================================
// 10. CHOOSE APPLICATION
// ============================================================================
export interface ChooseApplicationOptions {
  prompt?: string;
  title?: string;
}

export async function chooseApplication(options: ChooseApplicationOptions = {}): Promise<string | null> {
  const promptOpt = options.prompt ? `with prompt "${escape(options.prompt)}"` : "";
  const titleOpt = options.title ? `with title "${escape(options.title)}"` : "";

  const script = `
    try
      set res to choose application ${promptOpt} ${titleOpt} as alias
      return "SUCCESS:" & POSIX path of res
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  return out === "CANCELED" ? null : out.replace(/^SUCCESS:/, "");
}

// ============================================================================
// 11. CHOOSE URL (Network Server Picker)
// ============================================================================
export interface ChooseUrlOptions {
  prompt?: string; 
  showing?: string[]; 
}

export async function chooseUrl(options: ChooseUrlOptions = {}): Promise<string | null> {
  const showingOpt = options.showing && options.showing.length > 0 
    ? `showing {${options.showing.map(s => `"${escape(s)}"`).join(", ")}}` 
    : "";

  const script = `
    try
      set res to choose URL ${showingOpt}
      return "SUCCESS:" & res
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  return out === "CANCELED" ? null : out.replace(/^SUCCESS:/, "");
}

// ============================================================================
// 12. TIMED / EPHEMERAL DIALOG
// ============================================================================
export interface TimedDialogOptions extends DialogOptions {
  timeoutSeconds: number; 
}

export interface TimedDialogResult extends DialogResult {
  gaveUp: boolean; 
}

export async function timedDialog(message: string, options: TimedDialogOptions): Promise<TimedDialogResult | null> {
  const timeoutOpt = `giving up after ${options.timeoutSeconds}`;
  const buttonsOpt = options.buttons ? `buttons {${options.buttons.map(b => `"${escape(b)}"`).join(", ")}}` : "";
  const defaultOpt = options.defaultButton ? `default button "${escape(options.defaultButton)}"` : "";

  const script = `
    try
      set res to display dialog "${escape(message)}" ${buttonsOpt} ${defaultOpt} ${timeoutOpt}
      set isGaveUp to gave up of res
      set btn to button returned of res
      
      if isGaveUp then
        return "SUCCESS:GAVE_UP|||" & btn
      else
        return "SUCCESS:CLICKED|||" & btn
      end if
    on error number -128
      return "CANCELED"
    end try
  `;

  const out = await runAppleScript(script);
  if (out === "CANCELED") return null;

  const cleanOut = out.replace(/^SUCCESS:/, "");
  const [status, button = ""] = cleanOut.split("|||");

  return {
    gaveUp: status === "GAVE_UP",
    button: button
  };
}

// ============================================================================
// 13. AUDITORY "DIALOG" (System Text-to-Speech)
// ============================================================================
export interface SayOptions {
  voice?: string; 
  rate?: number; 
}

export async function say(text: string, options: SayOptions = {}): Promise<void> {
  const voiceOpt = options.voice ? `using "${escape(options.voice)}"` : "";
  const rateOpt = options.rate ? `speaking rate ${options.rate}` : "";

  const script = `say "${escape(text)}" ${voiceOpt} ${rateOpt}`;
  await runAppleScript(script);
}

// ============================================================================
// 14. SECURE ADMIN / TOUCH ID PROMPT
// ============================================================================
export async function promptAdmin(reason: string): Promise<boolean> {
  const script = `
    try
      do shell script "echo 'authenticated'" with prompt "${escape(reason)}" with administrator privileges
      return "SUCCESS"
    on error errMsg number errNum
      if errNum is -128 then
        return "CANCELED"
      else
        return "FAILED"
      end if
    end try
  `;

  const out = await runAppleScript(script);
  return out === "SUCCESS";
}