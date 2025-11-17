import { spawn } from "child_process";
import { createWriteStream } from "fs";
import { writeFile } from "fs/promises";

export class ProgramCompiler {
  #output: string;
  #entrypoint: string;

  constructor(output: string, entrypoint: string) {
    this.#output = output;
    this.#entrypoint = entrypoint;
  }

  async bundle() {
    const proc = spawn(
      "bun",
      [
        "build",
        "--target node",
        "--packages external",
        "--format esm",
        this.#entrypoint,
      ],
      {
        cwd: process.cwd(),
      }
    );

    proc.stdout.pipe(createWriteStream(this.#output));

    await new Promise((r) => proc.on("exit", r));
  }
}
