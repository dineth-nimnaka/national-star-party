import React, { useEffect, useState, useRef } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { collection, query, where, getDocs, updateDoc, doc, arrayUnion, Timestamp, increment } from "firebase/firestore";
import { db } from "../firebase/config";
import { CheckCircle2, XCircle, AlertTriangle, RefreshCw, Utensils, UserCheck } from "lucide-react";

const playSound = (type) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (type === "success") {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc1.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
      gain1.gain.setValueAtTime(0.3, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.3);
    } else {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sawtooth";
      osc2.frequency.setValueAtTime(180, ctx.currentTime);
      osc2.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.4);
      gain2.gain.setValueAtTime(0.4, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start();
      osc2.stop(ctx.currentTime + 0.4);
    }
  } catch (err) { console.error("Audio error:", err); }
};

export default function QRScanner() {
  const [scanMode, setScanMode] = useState("entrance");
  const [scanStatus, setScanStatus] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const html5QrcodeRef = useRef(null);
  const isProcessingRef = useRef(false);
  const cooldownTimerRef = useRef(null);

  const startCooldown = () => {
    isProcessingRef.current = true;
    setCooldown(3);
    let secondsLeft = 3;
    cooldownTimerRef.current = setInterval(() => {
      secondsLeft -= 1;
      setCooldown(secondsLeft);
      if (secondsLeft <= 0) {
        clearInterval(cooldownTimerRef.current);
        isProcessingRef.current = false;
      }
    }, 1000);
  };

  const handleScanSuccess = async (qrHash) => {
    if (isProcessingRef.current) return;
    startCooldown();

    try {
      const studentsRef = collection(db, "students");
      const q = query(studentsRef, where("qrHash", "==", qrHash.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        playSound("error");
        setScanStatus({ type: "error", title: "Invalid QR Code!", message: "No registered student found." });
        return;
      }

      const studentDoc = querySnapshot.docs[0];
      const studentData = studentDoc.data();
      const studentRef = doc(db, "students", studentDoc.id);

      if (scanMode === "entrance") {
        if (studentData.isCheckedIn) {
          playSound("error");
          setScanStatus({ type: "warning", title: "Already Checked-In!", message: "Student was marked present earlier.", student: studentData });
        } else {
          await updateDoc(studentRef, { isCheckedIn: true, checkedInTime: Timestamp.now(), mealsAllowed: 3, mealsRedeemed: 0 });
          playSound("success");
          setScanStatus({ type: "success", title: "Check-In Approved!", message: "3 Meals Unlocked!", student: studentData });
        }
      }

      if (scanMode === "meal") {
        if (!studentData.isCheckedIn) {
          playSound("error");
          setScanStatus({ type: "error", title: "Access Denied!", message: "Not checked-in at the entrance.", student: studentData });
          return;
        }
        const redeemed = studentData.mealsRedeemed || 0;
        if (redeemed >= 3) {
          playSound("error");
          setScanStatus({ type: "error", title: "Meal Limit Reached!", message: "Already claimed 3 meals.", student: { ...studentData, mealsRedeemed: redeemed } });
        } else {
          const nextMealNum = redeemed + 1;
          await updateDoc(studentRef, { mealsRedeemed: increment(1), mealLogs: arrayUnion({ mealNo: nextMealNum, time: Timestamp.now() }) });
          playSound("success");
          setScanStatus({ type: "success", title: `Meal ${nextMealNum} Approved!`, message: `Successfully issued meal (${nextMealNum}/3).`, student: { ...studentData, mealsRedeemed: nextMealNum } });
        }
      }
    } catch (error) {
      playSound("error");
      setScanStatus({ type: "error", title: "System Error!", message: "Failed to connect to database." });
    }
  };

  useEffect(() => {
    const html5Qrcode = new Html5Qrcode("reader", { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
    html5QrcodeRef.current = html5Qrcode;
    html5Qrcode.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 250 } }, (decodedText) => handleScanSuccess(decodedText), () => {}).then(() => setIsScanning(true)).catch((err) => setIsScanning(false));
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
        html5QrcodeRef.current.stop().catch(() => {});
      }
    };
  }, [scanMode]);

  return (
    <div className="max-w-md mx-auto p-4 space-y-4 font-sans">
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold">Event Scanner</h2>
          <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded-full border border-indigo-500/30">Univermail</span>
        </div>
        <div className="grid grid-cols-2 gap-2 bg-slate-800 p-1 rounded-xl">
          <button onClick={() => setScanMode("entrance")} className={`flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition ${scanMode === "entrance" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}><UserCheck className="w-4 h-4" /> Entrance</button>
          <button onClick={() => setScanMode("meal")} className={`flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition ${scanMode === "meal" ? "bg-amber-600 text-white" : "text-slate-400 hover:text-white"}`}><Utensils className="w-4 h-4" /> Meal Counter</button>
        </div>
      </div>
      <div className="relative bg-black rounded-2xl overflow-hidden shadow-lg border border-slate-200">
        <div id="reader" className="w-full h-72"></div>
        {cooldown > 0 && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white z-10 transition">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
            <p className="text-lg font-bold">Cooldown Active</p>
            <p className="text-xs text-slate-400">Ready in {cooldown}s</p>
          </div>
        )}
      </div>
      {scanStatus && (
        <div className={`p-4 rounded-2xl border shadow-md space-y-2 ${scanStatus.type === "success" ? "bg-emerald-50 border-emerald-300 text-emerald-950" : scanStatus.type === "warning" ? "bg-amber-50 border-amber-300 text-amber-950" : "bg-rose-50 border-rose-300 text-rose-950"}`}>
          <div className="flex items-start gap-3">
            {scanStatus.type === "success" && <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />}
            {scanStatus.type === "warning" && <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />}
            {scanStatus.type === "error" && <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />}
            <div className="flex-1">
              <h3 className="font-bold text-base leading-tight">{scanStatus.title}</h3>
              <p className="text-xs opacity-90 mt-1">{scanStatus.message}</p>
              {scanStatus.student && (
                <div className="mt-3 pt-3 border-t border-black/10 text-xs space-y-1">
                  <p className="font-bold text-sm">{scanStatus.student.name || "N/A"}</p>
                  <p>Email: {scanStatus.student.email}</p>
                  <div className="flex justify-between items-center pt-1 font-semibold">
                    <span>Meals Used:</span>
                    <span className="bg-black/10 px-2 py-0.5 rounded">{scanStatus.student.mealsRedeemed || 0} / 3</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}