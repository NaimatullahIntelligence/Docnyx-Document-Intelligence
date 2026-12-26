import { readFileSync } from "node:fs";
import path from "node:path";
import { PdfError } from "./ops";

/**
 * Protect / Unlock PDF with QPDF compiled to WASM (@neslinesli93/qpdf-wasm,
 * ISC; the same QPDF engine as the qpdf-wasm package, which needs browser
 * Workers and cannot run in Node). AES-256 encryption, in-memory only:
 * passwords are never logged or stored.
 */

type QpdfModule = {
  FS: {
    writeFile: (name: string, data: Uint8Array) => void;
    readFile: (name: string) => Uint8Array;
  };
  callMain: (args: string[]) => number;
};

let wasmBinary: Buffer | null = null;

async function createQpdf(errors: string[]): Promise<QpdfModule> {
  if (!wasmBinary) {
    wasmBinary = readFileSync(
      path.join(process.cwd(), "node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm"),
    );
  }
  const createModule = (await import("@neslinesli93/qpdf-wasm")).default as unknown as (
    options: Record<string, unknown>,
  ) => Promise<QpdfModule>;
  return createModule({
    wasmBinary,
    noInitialRun: true,
    print: () => {},
    printErr: (line: string) => errors.push(line),
  });
}

async function runQpdf(
  input: Uint8Array,
  args: (inputName: string, outputName: string) => string[],
): Promise<Uint8Array> {
  if (input.length < 5 || Buffer.from(input.slice(0, 5)).toString("latin1") !== "%PDF-") {
    throw new PdfError("This file type is not supported here. Choose a PDF file.", "unsupported_file");
  }
  const errors: string[] = [];
  const qpdf = await createQpdf(errors);
  qpdf.FS.writeFile("/input.pdf", input);
  let code: number;
  try {
    code = qpdf.callMain(args("/input.pdf", "/output.pdf"));
  } catch (error) {
    code = (error as { status?: number })?.status ?? 2;
  }
  if (code !== 0) {
    const detail = errors.join(" ");
    if (/invalid password/i.test(detail)) {
      throw new PdfError(
        "That password did not open this file. Check it and try again.",
        "wrong_password",
      );
    }
    throw new PdfError("This file could not be opened. Try another file.", "cannot_open");
  }
  try {
    return qpdf.FS.readFile("/output.pdf");
  } catch {
    throw new PdfError("This file could not be opened. Try another file.", "cannot_open");
  }
}

/** Encrypt with AES-256. The same password is user and owner password. */
export async function protectPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (!password) throw new PdfError("Enter a password to protect this PDF.", "no_password");
  return runQpdf(bytes, (input, output) => [
    "--encrypt",
    password,
    password,
    "256",
    "--",
    input,
    output,
  ]);
}

/** Remove encryption using the file's own password. No cracking. */
export async function unlockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (!password) throw new PdfError("Enter the password for this PDF.", "no_password");
  try {
    return await runQpdf(bytes, (input, output) => [`--password=${password}`, "--decrypt", input, output]);
  } catch (error) {
    // QPDF writes "invalid password" to stderr outside printErr in Node, so
    // distinguish by the encryption dictionary: an encrypted file that
    // fails to decrypt was given the wrong password.
    if (
      error instanceof PdfError &&
      error.code === "cannot_open" &&
      Buffer.from(bytes).includes("/Encrypt")
    ) {
      throw new PdfError(
        "That password did not open this file. Check it and try again.",
        "wrong_password",
      );
    }
    throw error;
  }
}
