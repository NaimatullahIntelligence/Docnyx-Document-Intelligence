/**
 * Protect / Unlock PDF, entirely in the browser.
 *
 * QPDF (compiled to WebAssembly, @neslinesli93/qpdf-wasm) does real
 * AES-256 encryption and decryption on the user's device. The file and
 * the password never leave the browser: nothing is uploaded, logged or
 * stored. Unlock only works with the password the user already knows;
 * this is not a password-cracking tool.
 */

export class ProtectError extends Error {}

type QpdfInstance = {
  callMain: (args: string[]) => number;
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
  };
};


type QpdfFactory = typeof import("@neslinesli93/qpdf-wasm").default;

let gluePromise: Promise<QpdfFactory> | null = null;

/**
 * The QPDF glue script is a UMD bundle that publishes a global
 * `Module` factory. Load it with a script tag (served from
 * /api/qpdf-js) so the bundler never resolves its Node-only requires.
 */
function loadQpdfGlue(): Promise<QpdfFactory> {
  gluePromise ??= new Promise<QpdfFactory>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/api/qpdf-js";
    script.onload = () => {
      const factory = (window as unknown as { Module?: QpdfFactory }).Module;
      if (typeof factory === "function") resolve(factory);
      else reject(new ProtectError("The PDF protection engine could not be loaded."));
    };
    script.onerror = () =>
      reject(new ProtectError("The PDF protection engine could not be loaded."));
    document.head.appendChild(script);
  });
  return gluePromise;
}

async function runQpdf(args: string[], input: Uint8Array, locateFile = "/api/qpdf"): Promise<Uint8Array> {
  // In the browser the QPDF glue script is served as a static asset
  // (/api/qpdf-js) so the bundler never tries to resolve its Node-only
  // fs/path requires. In Node (smoke tests) the package is imported.
  const createModule =
    typeof window === "undefined"
      ? (await import("@neslinesli93/qpdf-wasm")).default
      : await loadQpdfGlue();
  const qpdf = (await createModule({
    locateFile: () => locateFile,
  })) as unknown as QpdfInstance;
  qpdf.FS.writeFile("/input.pdf", input);
  const code = qpdf.callMain(args);
  if (code !== 0) {
    throw new ProtectError(
      "QPDF could not process this file. Check that it is a valid PDF and, for Unlock, that the password is correct.",
    );
  }
  try {
    return qpdf.FS.readFile("/output.pdf");
  } catch {
    throw new ProtectError("QPDF did not produce an output file for this PDF.");
  }
}

export async function protectPdf(
  data: Uint8Array,
  userPassword: string,
  ownerPassword?: string,
  locateFile?: string,
): Promise<Uint8Array> {
  if (!userPassword) throw new ProtectError("Enter a password to protect the PDF.");
  const owner = ownerPassword?.trim() ? ownerPassword : userPassword;
  return runQpdf(
    ["--encrypt", userPassword, owner, "256", "--", "/input.pdf", "/output.pdf"],
    data,
    locateFile,
  );
}

export async function unlockPdf(data: Uint8Array, password: string, locateFile?: string): Promise<Uint8Array> {
  if (!password) throw new ProtectError("Enter the PDF password to unlock it.");
  return runQpdf(
    [`--password=${password}`, "--decrypt", "/input.pdf", "/output.pdf"],
    data,
    locateFile,
  );
}
