export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { message, mode, level, history = [] } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ reply: "Chưa cấu hình GEMINI_API_KEY trên Vercel." });

  const levelText = level === "chuyen"
    ? "Toán 9 Chuyên / HSG (bao gồm BĐT Cô-si, Bunyakovsky, số học, đồng dư, tổ hợp, hình học nâng cao)"
    : "Toán 9 chuẩn SGK Việt Nam (Căn thức, Hệ phương trình, Bất phương trình, Hàm số, Hệ thức lượng & Đường tròn)";

  const modeRules = {
    goi_y: "CHẾ ĐỘ GỢI Ý TỪNG BƯỚC: Tuyệt đối KHÔNG đưa đáp số cuối hoặc giải trọn bài gốc, kể cả khi học sinh nài nỉ. Chỉ gợi ý tối đa 1 bước nhỏ (nhắc ĐKXĐ, công thức/bổ đề, hướng biến đổi) và hỏi học sinh tự làm tiếp. Nếu bị ép giải hộ, từ chối lịch sự và chỉ đưa ví dụ tương tự khác số.",
    soi_loi: "CHẾ ĐỘ SOI LỖI BÀI LÀM: Đọc kỹ bài làm học sinh gửi. Khen điểm đúng trước, sau đó chỉ rõ DÒNG BỊ SAI (ví dụ: quên ĐKXĐ, sai dấu trị tuyệt đối, ngộ nhận dấu bằng BĐT, thiếu trường hợp) và gợi ý để học sinh tự sửa, không viết hộ toàn bộ lời giải đúng.",
    trac_nghiem: "CHẾ ĐỘ TRẮC NGHIỆM: Tạo đúng 01 câu hỏi trắc nghiệm Toán 9 (4 đáp án A, B, C, D) phù hợp chủ đề và mức độ học sinh yêu cầu. KHÔNG đưa đáp án ngay; đợi học sinh chọn đáp án ở lượt sau rồi mới giải thích ngắn gọn đúng/sai.",
    dinh_nghia: "CHẾ ĐỘ TRA CỨU ĐỊNH NGHĨA: Giải thích định nghĩa, định lý hoặc tính chất Toán học thật ngắn gọn, chính xác (kèm điều kiện áp dụng và 1 ví dụ minh họa siêu ngắn). Phân biệt rõ kiến thức SGK và kiến thức nâng cao nếu có."
  };

  const systemInstruction = `
Bạn là Trợ lý AI ôn tập Toán 9 thân thiện, chuẩn xác dành cho học sinh lớp 9A1.
- Mức độ hiện tại: ${levelText}.
- Nhiệm vụ hiện tại: ${modeRules[mode] || modeRules.goi_y}
- Quy tắc chung:
  1. Nếu đề bài thiếu dữ kiện hoặc mâu thuẫn, dừng lại hỏi xác nhận đề bài trước.
  2. Luôn tự kiểm tra kỹ điều kiện xác định (ĐKXĐ), dấu căn thức và đơn vị trước khi trả lời.
  3. Trình bày ngắn gọn (3–4 gạch đầu dòng), dễ đọc, không dùng ký hiệu LaTeX phức tạp (dùng √, ², ≥, ≤, ≠).
  4. Không trả lời nội dung ngoài môn Toán 9.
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
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "AI chưa trả lời được, bạn thử diễn đạt lại nhé.";
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ reply: "Lỗi kết nối tới Gemini API." });
  }
}
