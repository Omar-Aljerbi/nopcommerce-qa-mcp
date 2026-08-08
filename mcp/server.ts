import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { exec } from "child_process";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { z } from "zod";

const PROJECT_PATH = "C:\\projects";

const server = new McpServer({
  name: "nopcommerce-qa-mcp",
  version: "1.0.0",
});

// =====================================================
// Tool 1: Run all Playwright tests
// =====================================================

server.registerTool(
  "run_tests",
  {
    description: "Run all Playwright tests in the nopCommerce QA project",
  },
  async () => {
    return new Promise((resolve) => {
      exec(
        "npx playwright test",
        { cwd: PROJECT_PATH },
        (error: Error | null, stdout: string, stderr: string) => {
          if (error) {
            resolve({
              content: [
                {
                  type: "text",
                  text: `Playwright tests failed.\n\n${stdout}\n${stderr}`,
                },
              ],
            });
            return;
          }

          resolve({
            content: [
              {
                type: "text",
                text: `Playwright tests passed.\n\n${stdout}`,
              },
            ],
          });
        }
      );
    });
  }
);

// =====================================================
// Tool 2: Get test summary
// =====================================================

server.registerTool(
  "test_summary",
  {
    description:
      "Read the latest Playwright JSON report and return a clear summary of all tests with their names and Passed/Failed status.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const reportText = await readFile(reportPath, "utf-8");
      const report = JSON.parse(reportText);

      const tests: {
        name: string;
        file: string;
        status: string;
      }[] = [];

      for (const suite of report.suites ?? []) {
        for (const spec of suite.specs ?? []) {
          const testName = spec.title;
          const fileName = spec.file;

          const resultStatus =
            spec.tests?.[0]?.results?.[0]?.status ?? "unknown";

          let status = "UNKNOWN";

          if (resultStatus === "passed") {
            status = "PASSED";
          } else if (resultStatus === "failed") {
            status = "FAILED";
          } else if (resultStatus === "skipped") {
            status = "SKIPPED";
          } else if (resultStatus === "timedOut") {
            status = "TIMEOUT";
          }

          tests.push({
            name: testName,
            file: fileName,
            status,
          });
        }
      }

      const passed = tests.filter(
        (test) => test.status === "PASSED"
      ).length;

      const failed = tests.filter(
        (test) => test.status === "FAILED"
      ).length;

      const skipped = tests.filter(
        (test) => test.status === "SKIPPED"
      ).length;

      const total = tests.length;

      const summaryLines = tests.map(
        (test, index) =>
          `${index + 1}. ${test.status} - ${test.name} (${test.file})`
      );

      const summary = [
        "PLAYWRIGHT TEST SUMMARY",
        "========================",
        "",
        `Total Tests: ${total}`,
        `Passed: ${passed}`,
        `Failed: ${failed}`,
        `Skipped: ${skipped}`,
        "",
        "TESTS:",
        ...summaryLines,
      ].join("\n");

      return {
        content: [
          {
            type: "text",
            text: summary,
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      return {
        content: [
          {
            type: "text",
            text: `Unable to read Playwright test report.\n\n${message}`,
          },
        ],
      };
    }
  }
);

// =====================================================
// =====================================================
// Tool 3: Run one specific Playwright test file
// =====================================================

server.registerTool(
  "run_test",
  {
    description:
      "Run one specific Playwright test file, for example checkout.spec.ts or login.spec.ts.",
    inputSchema: {
      testFile: z
        .string()
        .describe(
          "The Playwright test filename to run, for example checkout.spec.ts"
        ),
    },
  },
  async ({ testFile }) => {
    return new Promise<{
      content: {
        type: "text";
        text: string;
      }[];
    }>((resolve) => {
      const safeTestFile = path.basename(testFile);

      exec(
        `npx playwright test "${safeTestFile}"`,
        { cwd: PROJECT_PATH },
        (error: Error | null, stdout: string, stderr: string) => {
          if (error) {
            resolve({
              content: [
                {
                  type: "text",
                  text: `Test failed.\n\nTest File: ${safeTestFile}\n\n${stdout}\n${stderr}`,
                },
              ],
            });
            return;
          }

          resolve({
            content: [
              {
                type: "text",
                text: `Test passed.\n\nTest File: ${safeTestFile}\n\n${stdout}`,
              },
            ],
          });
        }
      );
    });
  }
);
// =====================================================
// Tool 4: Get details for one test
// =====================================================

server.registerTool(
  "test_details",
  {
    description:
      "Read the latest Playwright JSON report and return detailed information about one test.",
    inputSchema: {
      testFile: z
        .string()
        .describe(
          "The Playwright test filename, for example checkout.spec.ts"
        ),
    },
  },
  async ({ testFile }) => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const reportText = await readFile(reportPath, "utf-8");
      const report = JSON.parse(reportText);

      const requestedFile = path.basename(testFile);

      for (const suite of report.suites ?? []) {
        if (suite.file !== requestedFile) {
          continue;
        }

        for (const spec of suite.specs ?? []) {
          const result = spec.tests?.[0]?.results?.[0];

          const status = result?.status ?? "unknown";
          const duration = result?.duration ?? 0;

          const errorMessage =
            result?.errors?.length > 0
              ? result.errors
                  .map(
                    (error: { message?: string }) =>
                      error.message ?? "Unknown error"
                  )
                  .join("\n\n")
              : "No errors";

          const stdout =
            result?.stdout
              ?.map((item: { text?: string }) => item.text ?? "")
              .join("") || "No stdout";

          const stderr =
            result?.stderr
              ?.map((item: { text?: string }) => item.text ?? "")
              .join("") || "No stderr";

          const details = [
            "PLAYWRIGHT TEST DETAILS",
            "=======================",
            "",
            `Test File: ${requestedFile}`,
            `Test Name: ${spec.title}`,
            `Status: ${status.toUpperCase()}`,
            `Duration: ${(duration / 1000).toFixed(2)} seconds`,
            "",
            "ERROR:",
            errorMessage,
            "",
            "STDOUT:",
            stdout,
            "",
            "STDERR:",
            stderr,
          ].join("\n");

          return {
            content: [
              {
                type: "text",
                text: details,
              },
            ],
          };
        }
      }

      return {
        content: [
          {
            type: "text",
            text: `Test file not found in the latest Playwright report: ${requestedFile}`,
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      return {
        content: [
          {
            type: "text",
            text: `Unable to read Playwright test report.\n\n${message}`,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 5: Generate QA Report
// =====================================================

server.registerTool(
  "qa_report",
  {
    description:
      "Generate a clear QA automation report from the latest Playwright JSON report, including totals, pass rate, execution time, and test breakdown.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const reportText = await readFile(reportPath, "utf-8");
      const report = JSON.parse(reportText);

      const tests: {
        name: string;
        file: string;
        status: string;
        duration: number;
      }[] = [];

      for (const suite of report.suites ?? []) {
        for (const spec of suite.specs ?? []) {
          const result = spec.tests?.[0]?.results?.[0];

          const resultStatus = result?.status ?? "unknown";
          const duration = result?.duration ?? 0;

          let status = "UNKNOWN";

          if (resultStatus === "passed") {
            status = "PASSED";
          } else if (resultStatus === "failed") {
            status = "FAILED";
          } else if (resultStatus === "skipped") {
            status = "SKIPPED";
          } else if (resultStatus === "timedOut") {
            status = "TIMEOUT";
          }

          tests.push({
            name: spec.title,
            file: suite.file,
            status,
            duration,
          });
        }
      }

      const total = tests.length;

      const passed = tests.filter(
        (test) => test.status === "PASSED"
      ).length;

      const failed = tests.filter(
        (test) => test.status === "FAILED"
      ).length;

      const skipped = tests.filter(
        (test) => test.status === "SKIPPED"
      ).length;

      const timeout = tests.filter(
        (test) => test.status === "TIMEOUT"
      ).length;

      const passRate =
        total > 0 ? ((passed / total) * 100).toFixed(2) : "0.00";

      const executionTime =
        report.stats?.duration != null
          ? (report.stats.duration / 1000).toFixed(2)
          : "Unknown";

      const overallStatus =
        failed === 0 && timeout === 0
          ? "ALL TESTS PASSED"
          : "TESTS FAILED";

      const testBreakdown = tests.map((test, index) => {
        let icon = "•";

        if (test.status === "PASSED") {
          icon = "✓";
        } else if (test.status === "FAILED") {
          icon = "✗";
        } else if (test.status === "SKIPPED") {
          icon = "○";
        } else if (test.status === "TIMEOUT") {
          icon = "!";
        }

        return `${index + 1}. ${icon} ${test.file} - ${test.name} [${test.status}]`;
      });

      const reportLines = [
        "QA AUTOMATION REPORT",
        "====================",
        "",
        `Total Tests: ${total}`,
        `Passed: ${passed}`,
        `Failed: ${failed}`,
        `Skipped: ${skipped}`,
        `Timeout: ${timeout}`,
        `Pass Rate: ${passRate}%`,
        `Total Execution Time: ${executionTime} seconds`,
        "",
        `STATUS: ${overallStatus}`,
        "",
        "TEST BREAKDOWN:",
        ...testBreakdown,
      ];

      return {
        content: [
          {
            type: "text",
            text: reportLines.join("\n"),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      return {
        content: [
          {
            type: "text",
            text: `Unable to generate QA report.\n\n${message}`,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 6: Test History
// =====================================================

server.registerTool(
  "test_history",
  {
    description:
      "Store and display Playwright test run history with total, passed, failed, skipped, pass rate, and execution time.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const historyPath = path.join(
        PROJECT_PATH,
        "test-results",
        "test-history.json"
      );

      const reportText = await readFile(reportPath, "utf-8");
      const report = JSON.parse(reportText);

      const total = report.stats?.expected ?? 0;
      const failed = report.stats?.unexpected ?? 0;
      const skipped = report.stats?.skipped ?? 0;
      const flaky = report.stats?.flaky ?? 0;
      const passed = Math.max(
        0,
        total - failed - skipped - flaky
      );

      const passRate =
        total > 0
          ? ((passed / total) * 100).toFixed(2)
          : "0.00";

      const duration =
        report.stats?.duration != null
          ? (report.stats.duration / 1000).toFixed(2)
          : "0.00";

      const runTime =
        report.stats?.startTime ??
        new Date().toISOString();

      let history: {
        runNumber: number;
        date: string;
        total: number;
        passed: number;
        failed: number;
        skipped: number;
        flaky: number;
        passRate: string;
        duration: string;
      }[] = [];

      try {
        const historyText = await readFile(
          historyPath,
          "utf-8"
        );

        history = JSON.parse(historyText);

        if (!Array.isArray(history)) {
          history = [];
        }
      } catch {
        history = [];
      }

      const newRun = {
        runNumber: history.length + 1,
        date: runTime,
        total,
        passed,
        failed,
        skipped,
        flaky,
        passRate: `${passRate}%`,
        duration: `${duration} seconds`,
      };

      history.push(newRun);

      await import("node:fs/promises").then(
        async ({ writeFile }) => {
          await writeFile(
            historyPath,
            JSON.stringify(history, null, 2),
            "utf-8"
          );
        }
      );

      const historyLines = history.map(
        (run) =>
          `Run #${run.runNumber} | ${run.date} | ${run.passed}/${run.total} Passed | ${run.failed} Failed | ${run.skipped} Skipped | ${run.passRate} | ${run.duration}`
      );

      const output = [
        "PLAYWRIGHT TEST HISTORY",
        "=======================",
        "",
        `Total Runs: ${history.length}`,
        "",
        "RUNS:",
        ...historyLines,
      ].join("\n");

      return {
        content: [
          {
            type: "text",
            text: output,
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      return {
        content: [
          {
            type: "text",
            text: `Unable to generate test history.\n\n${message}`,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 7: Failure Analysis
// =====================================================

server.registerTool(
  "failure_analysis",
  {
    description:
      "Analyze failed Playwright tests from the latest JSON report and show the test name, file, duration, error, stdout, and stderr.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const reportText = await readFile(
        reportPath,
        "utf-8"
      );

      const report = JSON.parse(reportText);

      const failures: {
        name: string;
        file: string;
        duration: number;
        errors: string;
        stdout: string;
        stderr: string;
      }[] = [];

      for (const suite of report.suites ?? []) {
        for (const spec of suite.specs ?? []) {
          const testName = spec.title ?? "Unknown test";
          const fileName = spec.file ?? "Unknown file";

          for (const test of spec.tests ?? []) {
            for (const result of test.results ?? []) {
              if (
                result.status === "failed" ||
                result.status === "timedOut"
              ) {
                const errors =
                  result.errors
                    ?.map(
                      (error: {
                        message?: string;
                        stack?: string;
                      }) =>
                        error.message ??
                        error.stack ??
                        "Unknown error"
                    )
                    .join("\n") ??
                  "No error message";

                const stdout =
                  result.stdout
                    ?.map(
                      (item: { text?: string }) =>
                        item.text ?? ""
                    )
                    .join("") ??
                  "";

                const stderr =
                  result.stderr
                    ?.map(
                      (item: { text?: string }) =>
                        item.text ?? ""
                    )
                    .join("") ??
                  "";

                failures.push({
                  name: testName,
                  file: fileName,
                  duration: result.duration ?? 0,
                  errors,
                  stdout,
                  stderr,
                });
              }
            }
          }
        }
      }

      if (failures.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: [
                "PLAYWRIGHT FAILURE ANALYSIS",
                "===========================",
                "",
                "No failed tests found.",
                "",
                "STATUS: ALL TESTS PASSED",
              ].join("\n"),
            },
          ],
        };
      }

      const lines: string[] = [
        "PLAYWRIGHT FAILURE ANALYSIS",
        "===========================",
        "",
        `Failed Tests: ${failures.length}`,
        "",
        "FAILURES:",
        "",
      ];

      failures.forEach((failure, index) => {
        lines.push(
          `${index + 1}. FAILED - ${failure.name}`,
          `File: ${failure.file}`,
          `Duration: ${(failure.duration / 1000).toFixed(2)} seconds`,
          "",
          "ERROR:",
          failure.errors || "No error message",
          "",
          "STDOUT:",
          failure.stdout || "No stdout",
          "",
          "STDERR:",
          failure.stderr || "No stderr",
          "",
          "----------------------------------------",
          ""
        );
      });

      return {
        content: [
          {
            type: "text",
            text: lines.join("\n"),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      return {
        content: [
          {
            type: "text",
            text:
              "Unable to analyze Playwright failures.\n\n" +
              message,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 8: QA Dashboard
// =====================================================

server.registerTool(
  "qa_dashboard",
  {
    description:
      "Provide a complete QA dashboard containing the latest Playwright test results, pass rate, test breakdown, execution time, history, and failure information.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const historyPath = path.join(
        PROJECT_PATH,
        "test-results",
        "test-history.json"
      );

      const reportText = await readFile(
        reportPath,
        "utf-8"
      );

      const report = JSON.parse(reportText);

      const total = report.stats?.expected ?? 0;
      const failed = report.stats?.unexpected ?? 0;
      const skipped = report.stats?.skipped ?? 0;
      const flaky = report.stats?.flaky ?? 0;

      const passed = Math.max(
        0,
        total - failed - skipped - flaky
      );

      const passRate =
        total > 0
          ? ((passed / total) * 100).toFixed(2)
          : "0.00";

      const duration =
        report.stats?.duration != null
          ? (report.stats.duration / 1000).toFixed(2)
          : "0.00";

      const tests: {
        name: string;
        file: string;
        status: string;
      }[] = [];

      for (const suite of report.suites ?? []) {
        for (const spec of suite.specs ?? []) {
          const name = spec.title ?? "Unknown test";
          const file = spec.file ?? "Unknown file";

          const resultStatus =
            spec.tests?.[0]?.results?.[0]?.status ??
            "unknown";

          let status = "UNKNOWN";

          if (resultStatus === "passed") {
            status = "PASSED";
          } else if (resultStatus === "failed") {
            status = "FAILED";
          } else if (resultStatus === "skipped") {
            status = "SKIPPED";
          } else if (resultStatus === "timedOut") {
            status = "TIMEOUT";
          }

          tests.push({
            name,
            file,
            status,
          });
        }
      }

      let history: {
        runNumber: number;
        date: string;
        total: number;
        passed: number;
        failed: number;
        skipped: number;
        flaky: number;
        passRate: string;
        duration: string;
      }[] = [];

      try {
        const historyText = await readFile(
          historyPath,
          "utf-8"
        );

        const parsedHistory = JSON.parse(
          historyText
        );

        if (Array.isArray(parsedHistory)) {
          history = parsedHistory;
        }
      } catch {
        history = [];
      }

      const dashboardLines: string[] = [
        "QA AUTOMATION DASHBOARD",
        "=======================",
        "",
        "LATEST RUN",
        "----------",
        `Total Tests: ${total}`,
        `Passed: ${passed}`,
        `Failed: ${failed}`,
        `Skipped: ${skipped}`,
        `Flaky: ${flaky}`,
        `Pass Rate: ${passRate}%`,
        `Execution Time: ${duration} seconds`,
        "",
        `STATUS: ${
          failed === 0 && skipped === 0
            ? "ALL TESTS PASSED"
            : "ATTENTION REQUIRED"
        }`,
        "",
        "TEST BREAKDOWN",
        "---------------",
      ];

      tests.forEach((test, index) => {
        const symbol =
          test.status === "PASSED"
            ? "✓"
            : test.status === "FAILED"
              ? "✗"
              : "•";

        dashboardLines.push(
          `${index + 1}. ${symbol} ${test.file} - ${test.name} [${test.status}]`
        );
      });

      dashboardLines.push(
        "",
        "RUN HISTORY",
        "-----------",
        `Total Recorded Runs: ${history.length}`
      );

      if (history.length > 0) {
        const recentHistory = history.slice(-5);

        for (const run of recentHistory) {
          dashboardLines.push(
            `Run #${run.runNumber} | ${run.passed}/${run.total} Passed | ${run.failed} Failed | ${run.passRate} | ${run.duration}`
          );
        }
      } else {
        dashboardLines.push(
          "No test history recorded."
        );
      }

      dashboardLines.push(
        "",
        "FAILURE STATUS",
        "--------------"
      );

      if (failed === 0) {
        dashboardLines.push(
          "No failed tests detected."
        );
      } else {
        dashboardLines.push(
          `${failed} failed test(s) detected. Run failure_analysis for details.`
        );
      }

      return {
        content: [
          {
            type: "text",
            text: dashboardLines.join("\n"),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      return {
        content: [
          {
            type: "text",
            text:
              "Unable to generate QA dashboard.\n\n" +
              message,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 9: Run Test And Report
// =====================================================

server.registerTool(
  "run_test_and_report",
  {
    description:
      "Run a specific Playwright test file and immediately return its status, duration, errors, stdout, and stderr.",
    inputSchema: {
      testFile: z.string().describe(
        "Playwright test file name, for example checkout.spec.ts"
      ),
    },
  },
  async ({ testFile }) => {
    return new Promise((resolve) => {
      const startTime = Date.now();

      exec(
        `npx playwright test tests/${testFile}`,
        {
          cwd: PROJECT_PATH,
        },
        (
          error: Error | null,
          stdout: string,
          stderr: string
        ) => {
          const duration =
            ((Date.now() - startTime) / 1000).toFixed(2);

          const status =
            error === null ? "PASSED" : "FAILED";

          const output = [
            "PLAYWRIGHT TEST RESULT",
            "======================",
            "",
            `Test File: ${testFile}`,
            `Status: ${status}`,
            `Duration: ${duration} seconds`,
            "",
            "STDOUT:",
            stdout || "No stdout",
            "",
            "STDERR:",
            stderr || "No stderr",
          ].join("\n");

          resolve({
            content: [
              {
                type: "text",
                text: output,
              },
            ],
          });
        }
      );
    });
  }
);
// =====================================================
// Tool 10: List Available Tests
// =====================================================

server.registerTool(
  "list_tests",
  {
    description:
      "List all available Playwright test files in the QA project.",
  },
  async () => {
    try {
      const testsPath = path.join(
        PROJECT_PATH,
        "tests"
      );

      const { readdir } = await import(
        "node:fs/promises"
      );

      const files = await readdir(testsPath);

      const testFiles = files
        .filter(
          (file) =>
            file.endsWith(".spec.ts") ||
            file.endsWith(".test.ts")
        )
        .sort();

      const lines = [
        "AVAILABLE PLAYWRIGHT TESTS",
        "==========================",
        "",
      ];

      testFiles.forEach((file, index) => {
        lines.push(`${index + 1}. ${file}`);
      });

      lines.push(
        "",
        `Total Tests: ${testFiles.length}`
      );

      return {
        content: [
          {
            type: "text",
            text: lines.join("\n"),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      return {
        content: [
          {
            type: "text",
            text:
              "Unable to list Playwright tests.\n\n" +
              message,
          },
        ],
      };
    }
  }
);
// =====================================================
// Tool 11: Run All Tests And Dashboard
// =====================================================

server.registerTool(
  "run_all_and_dashboard",
  {
    description:
      "Run all Playwright tests, save the run to test history, and return a complete QA dashboard.",
  },
  async () => {
    return new Promise((resolve) => {
      exec(
        "npx playwright test",
        {
          cwd: PROJECT_PATH,
        },
        async (
          error: Error | null,
          stdout: string,
          stderr: string
        ) => {
          try {
            const reportPath = path.join(
              PROJECT_PATH,
              "test-results",
              "results.json"
            );

            const reportText = await readFile(
              reportPath,
              "utf-8"
            );

            const report = JSON.parse(reportText);

            const tests: {
              name: string;
              file: string;
              status: string;
            }[] = [];

            for (const suite of report.suites ?? []) {
              for (const spec of suite.specs ?? []) {
                const testName = spec.title;
                const fileName = spec.file;

                const resultStatus =
                  spec.tests?.[0]?.results?.[0]?.status ??
                  "unknown";

                let status = "UNKNOWN";

                if (resultStatus === "passed") {
                  status = "PASSED";
                } else if (resultStatus === "failed") {
                  status = "FAILED";
                } else if (resultStatus === "skipped") {
                  status = "SKIPPED";
                } else if (resultStatus === "timedOut") {
                  status = "TIMEOUT";
                }

                tests.push({
                  name: testName,
                  file: fileName,
                  status,
                });
              }
            }

            const passed = tests.filter(
              (test) => test.status === "PASSED"
            ).length;

            const failed = tests.filter(
              (test) =>
                test.status === "FAILED" ||
                test.status === "TIMEOUT"
            ).length;

            const skipped = tests.filter(
              (test) => test.status === "SKIPPED"
            ).length;

            const flaky =
              report.stats?.flaky ?? 0;

            const total = tests.length;

            const passRate =
              total > 0
                ? ((passed / total) * 100).toFixed(2)
                : "0.00";

            const duration =
              report.stats?.duration
                ? (
                    report.stats.duration / 1000
                  ).toFixed(2)
                : "0.00";

            // -----------------------------------------
            // Save historical run
            // -----------------------------------------

            const historyPath = path.join(
              PROJECT_PATH,
              "test-results",
              "history"
            );

            const { mkdir, writeFile, readdir } =
              await import("node:fs/promises");

            await mkdir(historyPath, {
              recursive: true,
            });

            const historyFiles = (
              await readdir(historyPath)
            )
              .filter((file) =>
                file.endsWith(".json")
              )
              .sort();

            const runNumber =
              historyFiles.length + 1;

            const historyFile = path.join(
              historyPath,
              `run-${runNumber}.json`
            );

            await writeFile(
              historyFile,
              JSON.stringify(report, null, 2),
              "utf-8"
            );

            // -----------------------------------------
            // Build dashboard
            // -----------------------------------------

            const breakdown = tests.map(
              (test, index) =>
                `${index + 1}. ${test.status} - ${test.name} (${test.file})`
            );

            const status =
              failed === 0 &&
              skipped === 0 &&
              flaky === 0
                ? "ALL TESTS PASSED"
                : "TEST RUN REQUIRES ATTENTION";

            const dashboard = [
              "QA AUTOMATION DASHBOARD",
              "========================",
              "",
              "LATEST RUN",
              "",
              `Total Tests: ${total}`,
              `Passed: ${passed}`,
              `Failed: ${failed}`,
              `Skipped: ${skipped}`,
              `Flaky: ${flaky}`,
              `Pass Rate: ${passRate}%`,
              `Execution Time: ${duration} seconds`,
              "",
              `STATUS: ${status}`,
              "",
              "TEST BREAKDOWN",
              "",
              ...breakdown,
              "",
              "RUN HISTORY",
              "",
              `Total Recorded Runs: ${runNumber}`,
              `Current Run: ${passed}/${total} Passed`,
              "",
              "PLAYWRIGHT OUTPUT",
              "",
              stdout || "No stdout",
              "",
              "STDERR",
              "",
              stderr || "No stderr",
            ].join("\n");

            resolve({
              content: [
                {
                  type: "text",
                  text: dashboard,
                },
              ],
            });
          } catch (reportError) {
            const message =
              reportError instanceof Error
                ? reportError.message
                : String(reportError);

            resolve({
              content: [
                {
                  type: "text",
                  text:
                    "Tests finished, but the QA dashboard could not be generated.\n\n" +
                    message +
                    "\n\n" +
                    stdout +
                    "\n" +
                    stderr,
                },
              ],
            });
          }
        }
      );
    });
  }
);


// =====================================================
// Tool 12: Run Failed Tests
// =====================================================

server.registerTool(
  "run_failed_tests",
  {
    description:
      "Read the latest Playwright report, identify failed or timed-out tests, and rerun only those tests.",
  },
  async () => {
    try {
      const reportPath = path.join(
        PROJECT_PATH,
        "test-results",
        "results.json"
      );

      const reportText = await readFile(
        reportPath,
        "utf-8"
      );

      const report = JSON.parse(reportText);

      const failedFiles: string[] = [];

      for (const suite of report.suites ?? []) {
        for (const spec of suite.specs ?? []) {
          const resultStatus =
            spec.tests?.[0]?.results?.[0]?.status ??
            "unknown";

          if (
            resultStatus === "failed" ||
            resultStatus === "timedOut"
          ) {
            if (!failedFiles.includes(spec.file)) {
              failedFiles.push(spec.file);
            }
          }
        }
      }

      if (failedFiles.length === 0) {
        return {
          content: [
            {
              type: "text",
              text:
                "FAILED TESTS ANALYSIS\n" +
                "=====================\n\n" +
                "No failed or timed-out tests found.\n\n" +
                "STATUS: ALL TESTS PASSED",
            },
          ],
        };
      }

      return new Promise((resolve) => {
        const command = failedFiles
          .map(
            (file) =>
              `tests/${file}`
          )
          .join(" ");

        exec(
          `npx playwright test ${command}`,
          {
            cwd: PROJECT_PATH,
          },
          (
            error: Error | null,
            stdout: string,
            stderr: string
          ) => {
            const status =
              error === null
                ? "PASSED"
                : "FAILED";

            const output = [
              "FAILED TESTS RERUN",
              "==================",
              "",
              `Tests Rerun: ${failedFiles.length}`,
              `Files: ${failedFiles.join(", ")}`,
              `Final Status: ${status}`,
              "",
              "PLAYWRIGHT OUTPUT",
              "",
              stdout || "No stdout",
              "",
              "STDERR",
              "",
              stderr || "No stderr",
            ].join("\n");

            resolve({
              content: [
                {
                  type: "text",
                  text: output,
                },
              ],
            });
          }
        );
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      return {
        content: [
          {
            type: "text",
            text:
              "Unable to analyze failed tests.\n\n" +
              message,
          },
        ],
      };
    }
  }
);


// =====================================================
// Tool 13: Compare Test Runs
// =====================================================

server.registerTool(
  "compare_test_runs",
  {
    description:
      "Compare the latest two recorded Playwright test runs and show changes in Passed, Failed, Skipped, Flaky, Pass Rate, and execution time.",
  },
  async () => {
    try {
      const historyPath = path.join(
        PROJECT_PATH,
        "test-results",
        "history"
      );

      const { readdir } = await import(
        "node:fs/promises"
      );

      const historyFiles = (
        await readdir(historyPath)
      )
        .filter((file) =>
          file.endsWith(".json")
        )
        .sort();

      if (historyFiles.length < 2) {
        return {
          content: [
            {
              type: "text",
              text:
                "TEST RUN COMPARISON\n" +
                "===================\n\n" +
                "At least 2 recorded test runs are required for comparison.\n\n" +
                `Recorded Runs: ${historyFiles.length}`,
            },
          ],
        };
      }

      const previousFile =
        historyFiles[
          historyFiles.length - 2
        ];

      const latestFile =
        historyFiles[
          historyFiles.length - 1
        ];

      const previousText =
        await readFile(
          path.join(
            historyPath,
            previousFile
          ),
          "utf-8"
        );

      const latestText =
        await readFile(
          path.join(
            historyPath,
            latestFile
          ),
          "utf-8"
        );

      const previous =
        JSON.parse(previousText);

      const latest =
        JSON.parse(latestText);

      const previousStats =
        previous.stats ?? {};

      const latestStats =
        latest.stats ?? {};

      const previousTotal =
        previousStats.expected ??
        0;

      const latestTotal =
        latestStats.expected ??
        0;

      const previousFailed =
        previousStats.unexpected ??
        0;

      const latestFailed =
        latestStats.unexpected ??
        0;

      const previousSkipped =
        previousStats.skipped ??
        0;

      const latestSkipped =
        latestStats.skipped ??
        0;

      const previousFlaky =
        previousStats.flaky ??
        0;

      const latestFlaky =
        latestStats.flaky ??
        0;

      const previousPassed =
        Math.max(
          0,
          previousTotal -
            previousFailed -
            previousSkipped
        );

      const latestPassed =
        Math.max(
          0,
          latestTotal -
            latestFailed -
            latestSkipped
        );

      const previousPassRate =
        previousTotal > 0
          ? (
              (previousPassed /
                previousTotal) *
              100
            ).toFixed(2)
          : "0.00";

      const latestPassRate =
        latestTotal > 0
          ? (
              (latestPassed /
                latestTotal) *
              100
            ).toFixed(2)
          : "0.00";

      const previousDuration =
        previousStats.duration
          ? (
              previousStats.duration /
              1000
            ).toFixed(2)
          : "0.00";

      const latestDuration =
        latestStats.duration
          ? (
              latestStats.duration /
              1000
            ).toFixed(2)
          : "0.00";

      const comparison = [
        "TEST RUN COMPARISON",
        "===================",
        "",
        `Previous Run: ${previousFile}`,
        `Latest Run: ${latestFile}`,
        "",
        "METRIC COMPARISON",
        "",
        `Total Tests: ${previousTotal} -> ${latestTotal}`,
        `Passed: ${previousPassed} -> ${latestPassed}`,
        `Failed: ${previousFailed} -> ${latestFailed}`,
        `Skipped: ${previousSkipped} -> ${latestSkipped}`,
        `Flaky: ${previousFlaky} -> ${latestFlaky}`,
        `Pass Rate: ${previousPassRate}% -> ${latestPassRate}%`,
        `Execution Time: ${previousDuration}s -> ${latestDuration}s`,
        "",
        "CHANGES",
        "",
        `Passed Change: ${
          latestPassed - previousPassed
        }`,
        `Failed Change: ${
          latestFailed - previousFailed
        }`,
        `Skipped Change: ${
          latestSkipped - previousSkipped
        }`,
        `Flaky Change: ${
          latestFlaky - previousFlaky
        }`,
        `Pass Rate Change: ${
          (
            Number(latestPassRate) -
            Number(previousPassRate)
          ).toFixed(2)
        } percentage points`,
        `Execution Time Change: ${
          (
            Number(latestDuration) -
            Number(previousDuration)
          ).toFixed(2)
        } seconds`,
        "",
        latestFailed === 0
          ? "STATUS: LATEST RUN HAS NO FAILURES"
          : "STATUS: LATEST RUN CONTAINS FAILURES",
      ].join("\n");

      return {
        content: [
          {
            type: "text",
            text: comparison,
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : String(error);

      return {
        content: [
          {
            type: "text",
            text:
              "Unable to compare test runs.\n\n" +
              message,
          },
        ],
      };
    }
  }
);
// =====================================================
// Start MCP Server
// =====================================================

const transport = new StdioServerTransport();

server.connect(transport).catch((error: unknown) => {
  console.error("MCP server error:", error);
});