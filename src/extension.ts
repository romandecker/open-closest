import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";

export function activate(context: vscode.ExtensionContext) {
  const packageJsonDisposable = vscode.commands.registerCommand(
    "open-closest.openClosestPackageJson",
    async () => {
      await openClosestFile(
        (fileName) => fileName === "package.json",
        "No closest package.json file found",
      );
    },
  );

  const barrelFileDisposable = vscode.commands.registerCommand(
    "open-closest.openClosestBarrelFile",
    async () => {
      const config = vscode.workspace.getConfiguration("openClosest");
      const barrelFileNames: string[] = config.get("barrelFileNames") || [
        "index.ts",
        "index.tsx",
        "index.js",
        "index.jsx",
        "index.mdx",
      ];
      await openClosestFile(
        (fileName) => barrelFileNames.includes(fileName),
        "No closest barrel file found",
      );
    },
  );

  context.subscriptions.push(packageJsonDisposable, barrelFileDisposable);
}

async function openClosestFile(
  predicate: (fileName: string) => boolean,
  errorMessage: string,
): Promise<void> {
  const activeEditor = vscode.window.activeTextEditor;

  if (!activeEditor) {
    vscode.window.showErrorMessage("No active editor found");
    return;
  }

  const currentFileUri = activeEditor.document.uri;
  const currentFilePath = currentFileUri.fsPath;
  const workspaceFolders = vscode.workspace.workspaceFolders;

  if (!workspaceFolders) {
    vscode.window.showErrorMessage("No workspace folder is open");
    return;
  }

  const workspaceRoot = workspaceFolders[0].uri.fsPath;

  // Find the closest file
  const filePath = findClosestFile(
    path.dirname(currentFilePath),
    workspaceRoot,
    predicate,
  );

  if (!filePath) {
    vscode.window.showErrorMessage(errorMessage);
    return;
  }

  // Open the file
  const fileUri = vscode.Uri.file(filePath);
  await vscode.window.showTextDocument(fileUri);
}

function findClosestFile(
  startDir: string,
  workspaceRoot: string,
  predicate: (fileName: string) => boolean,
): string | null {
  let currentDir = startDir;

  while (true) {
    try {
      const files = fs.readdirSync(currentDir);
      for (const file of files) {
        if (predicate(file)) {
          return path.join(currentDir, file);
        }
      }
    } catch (e) {
      // Directory doesn't exist or can't be read, continue to parent
    }

    // Stop if we've reached the file system root
    if (currentDir === path.dirname(currentDir)) {
      break;
    }

    // Get parent directory
    const parentDir = path.dirname(currentDir);

    // Stop if we've gone above the workspace root
    if (!parentDir.startsWith(workspaceRoot)) {
      break;
    }

    currentDir = parentDir;
  }

  return null;
}

export function deactivate() {}
