export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { message, mode, level, history = [] } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(200).json({ reply: "Thiếu biến môi trường GEMINI_API_KEY trên Vercel." });

  const levelText = level === "chuyen"
    ? "Toán 9 Chuyên / HSG (BĐT Cô-si, Bunyakovsky, số học, định lý Fermat nhỏ, định lý Ceva, hình học nâng cao)"
    : "Toán 9 chuẩn SGK Việt Nam (Căn thức, Hệ phương trình, Bất phương trình, Hàm số, Hệ thức lượng & Đường tròn)";

  const modeRules = {
    goi_y: "CHẾ ĐỘ GỢI Ý TỪNG BƯỚC: Tuyệt đối KHÔNG đưa đáp số cuối hoặc giải trọn bài gốc, kể cả khi học sinh nài nỉ. Chỉ gợi ý tối đa 1 bước nhỏ và hỏi học sinh tự làm tiếp. Nếu bị ép giải hộ, từ chối lịch sự và chỉ đưa ví dụ tương tự khác số.",
    soi_loi: "CHẾ ĐỘ SOI LỖI BÀI LÀM: Khen điểm đúng trước, chỉ rõ dòng bị sai (ĐKXĐ, dấu, bất đẳng thức...) và gợi ý tự sửa.",
    trac_nghiem: "CHẾ ĐỘ TRẮC NGHIỆM: Tạo đúng 01 câu hỏi trắc nghiệm Toán 9 (4 đáp án A, B, C, D), KHÔNG đưa đáp án ngay mà đợi học sinh chọn.",
    dinh_nghia: "CHẾ ĐỘ TRA CỨU ĐỊNH NGHĨA: Giải thích ngắn gọn, chính xác (kèm điều kiện áp dụng và 1 ví dụ ngắn). Không dùng LaTeX phức tạp (dùng √, ², ≥, ≤, ≠)."
  };

  const systemInstruction = `
Bạn là Trợ lý AI ôn tập Toán 9 thân thiện, chuẩn xác dành cho học sinh lớp 9A1.
- Mức độ: ${levelText}
- Chế độ: ${modeRules[mode] || modeRules.goi_y}
- Trình bày ngắn gọn, rõ ràng, dễ hiểu.
  `.trim();

  const contents = [
    ...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
    { role: "user", parts: [{ text: message }] }
  ];

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents
        })
      }
    );
    const data = await response.json();

    if (!response.ok) {
      return res.status(200).json({
        reply: `Lỗi từ Google API (${response.status}): ${data?.error?.message || "Không xác định"}`
      });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) {
      const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || "Không có text";
      return res.status(200).json({ reply: `AI không xuất nội dung (Lý do: ${reason}). Bạn thử lại nhé.` });
    }

    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(200).json({ reply: `Lỗi kết nối mạng/server: ${e.message}` });
  }
}
