import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params: { id?: string; code?: string } = {};
vi.mock("next/navigation", () => ({ useParams: () => params }));

import PublicAdvicePage from "@/app/a/[code]/page";
import DoctorCardPage from "@/app/doctor/[id]/page";
import NurseQueuePage from "@/app/nurse/page";

function makeCard(overrides: Record<string, unknown> = {}) {
  return {
    id: "enc-1",
    token_no: 2,
    status: "AWAITING_DOCTOR",
    name: "Demo Patient",
    age: 48,
    sex: null,
    pregnant: null,
    chief_complaint_ta: null,
    chief_complaint_en: "headache",
    duration_days: 5,
    severity: null,
    associated_symptoms_en: [],
    medications: [],
    allergies_en: [],
    chronic_conditions_en: ["diabetes"],
    red_flags: [],
    unclear: ["associated_symptoms", "sex"],
    quotes: [],
    summary_en: null,
    advice_en: null,
    advice_ta: null,
    advice_code: null,
    turns: [],
    ...overrides,
  };
}

function stubFetchJson(body: unknown, ok = true, status = 200) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok, status, statusText: "", json: async () => body }));
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("Doctor card fields", () => {
  beforeEach(() => vi.stubGlobal("AudioContext", undefined));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows unclear slots in amber, absent ones as not recorded, and a readable status", async () => {
    params.id = "enc-1";
    stubFetchJson(makeCard());
    render(<DoctorCardPage />);
    await flush();

    expect(screen.getByTestId("card-status").textContent).toBe("Awaiting doctor");
    expect(screen.getByTestId("unclear-associated_symptoms").textContent).toBe("unclear, ask patient");
    expect(screen.getByTestId("unclear-associated_symptoms").className).toContain("bg-amberpulse");
    expect(screen.getByText(/Severity:/).textContent).toContain("Not recorded");
    expect(screen.getByTestId("other-unclear").textContent).toContain("Sex");
  });

  it("keeps 'None reported' allergies neutral and only uses red for real allergies", async () => {
    params.id = "enc-1";
    stubFetchJson(makeCard());
    render(<DoctorCardPage />);
    await flush();
    const none = within(screen.getByTestId("allergies-value")).getByText("None reported");
    expect(none.className).not.toContain("B91C1C");
    cleanup();

    stubFetchJson(makeCard({ allergies_en: ["penicillin"] }));
    render(<DoctorCardPage />);
    await flush();
    const real = within(screen.getByTestId("allergies-value")).getByText("penicillin");
    expect(real.className).toContain("text-[#B91C1C]");
  });

  it("labels red-flag categories in plain words", async () => {
    params.id = "rf-1";
    const flag = { category: "chest_pain", term: "chest pain", utterance: "chest pain since morning", at: "x" };
    stubFetchJson(makeCard({ status: "RED_FLAG", red_flags: [flag] }));
    render(<DoctorCardPage />);
    await flush();

    const strip = screen.getByTestId("doctor-red-flag-strip");
    expect(strip.textContent).toContain("Chest pain:");
    expect(strip.textContent).not.toContain("chest_pain");
    expect(screen.getByTestId("card-status").textContent).toBe("Red flag");
  });

  it("shows the PIN message when the card needs a staff PIN", async () => {
    params.id = "enc-1";
    stubFetchJson({ detail: "Staff PIN required" }, false, 401);
    render(<DoctorCardPage />);
    await flush();
    expect(screen.getByRole("alert").textContent).toContain("Staff PIN required");
  });
});

describe("Nurse queue rows", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows status labels, not enum codes, in both the table and the phone cards", async () => {
    const row = {
      id: "p-1", token_no: 3, name: "Murugan", age: 64, status: "AWAITING_DOCTOR",
      red_flag: false, alert_dismissed: false, chief_complaint_en: "fever",
      created_at: "2026-11-28T10:00:00Z",
    };
    stubFetchJson([row]);
    render(<NurseQueuePage />);
    await flush();

    expect(screen.getAllByText("Awaiting doctor")).toHaveLength(2);
    expect(screen.queryByText("AWAITING_DOCTOR")).toBeNull();
    const cardLink = screen.getAllByRole("link").find((a) => a.closest("li"));
    expect(cardLink?.getAttribute("href")).toBe("/doctor/p-1");
  });
});

describe("Patient advice page", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the Tamil advice once loaded", async () => {
    params.code = "AbC123";
    stubFetchJson({ advice_ta: "தண்ணீர் நிறைய குடிங்க.", audio_id: null });
    render(<PublicAdvicePage />);
    await flush();
    expect(screen.getByTestId("public-advice-page").textContent).toContain("தண்ணீர் நிறைய குடிங்க.");
  });

  it("shows the not-found message when the code is unknown", async () => {
    params.code = "missing";
    stubFetchJson({ detail: "not found" }, false, 404);
    render(<PublicAdvicePage />);
    await flush();
    expect(screen.getByText(/Advice link not found/)).toBeTruthy();
  });
});
