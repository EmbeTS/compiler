import { mkdir } from "fs/promises";
import path from "path";
import {
  CFG_BOOTIMG_EBI_PATH,
  CFG_BOOTIMG_EKRNL_PATH,
  CFG_BOOTIMG_KERNEL_PATH,
  CFG_BOOTIMG_PROGRAM_PATH,
} from "./config/bootimg";
import { existsSync } from "fs";
import { writeFile } from "fs/promises";
import { readEmbeTSKernel } from "@embets/kernel";
import { ProgramCompiler } from "./program/compiler";

export class EmbetsCompiler {
  #cwd: string;
  #buildDir: string;
  #bootimgDir: string;
  #programCompiler: ProgramCompiler;

  #bootimgPaths: string[] = [];

  constructor(cwd: string) {
    this.#cwd = cwd;
    this.#buildDir = path.join(this.#cwd, "build");
    this.#bootimgDir = path.join(this.#buildDir, "bootimg");
    this.#programCompiler = new ProgramCompiler(
      path.join(this.#bootimgDir, CFG_BOOTIMG_PROGRAM_PATH),
      path.join(this.#cwd, "src/index.ts")
    );
  }

  getDefaultProgramPath() {
    return CFG_BOOTIMG_PROGRAM_PATH;
  }

  #addBootimgPath(p: string) {
    this.#bootimgPaths.push(p);
  }

  async #mkdir(p: string) {
    if (!existsSync(p))
      await mkdir(p, {
        recursive: true,
      });
  }

  async #write(p: string, c: string) {
    await this.#mkdir(path.dirname(p));
    await writeFile(p, c, "utf-8");
  }

  async prepareFs() {
    this.#mkdir(this.#buildDir);

    const dirs = ["program", "bootimg"];

    for (const dir of dirs) {
      this.#mkdir(path.join(this.#buildDir, dir));
    }
  }

  async buildKernel() {
    const kernelPath = path.join(this.#bootimgDir, CFG_BOOTIMG_KERNEL_PATH);
    const ekrnlPath = path.join(this.#bootimgDir, CFG_BOOTIMG_EKRNL_PATH);

    await this.#write(kernelPath, readEmbeTSKernel());
    await this.#write(ekrnlPath, CFG_BOOTIMG_KERNEL_PATH);

    this.#addBootimgPath(CFG_BOOTIMG_KERNEL_PATH);
    this.#addBootimgPath(CFG_BOOTIMG_EKRNL_PATH);
  }

  async buildEBI(entrypoint: string, entrypointType: "file") {
    const ebiPath = path.join(this.#bootimgDir, CFG_BOOTIMG_EBI_PATH);

    const data = {
      version: "1",
      entrypoint: entrypoint,
      entrypointType: entrypointType,
    };

    await this.#write(
      ebiPath,
      Object.entries(data)
        .map((kv) => kv.join("="))
        .join(";")
    );

    this.#addBootimgPath(CFG_BOOTIMG_EBI_PATH);
  }

  async buildProgram() {
    await this.#programCompiler.bundle();

    this.#addBootimgPath(CFG_BOOTIMG_PROGRAM_PATH);
  }

  async writeImage() {
    const imgMetaPath = path.join(this.#bootimgDir, "meta.json");

    this.#write(imgMetaPath, JSON.stringify(this.#bootimgPaths));
  }
}
