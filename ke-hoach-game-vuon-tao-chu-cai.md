# Kế hoạch game mầm non: Vườn táo chữ cái

Phiên bản cập nhật 1.1 — ngày 30/11/2026. Đây là tài liệu kế hoạch, chưa phải sản phẩm đã lập trình hoặc triển khai. Các quy tắc đã xác nhận và nội dung còn có thể tinh chỉnh được ghi riêng ở cuối.

## 1. Mục tiêu

Giúp trẻ nhận biết chữ I, T, L qua thao tác hái táo vào giỏ; cô điều khiển tiết học và theo dõi ba đội trên TV. Giao diện tiếng Việt, ít chữ, nút lớn, không yêu cầu cài ứng dụng hoặc tạo tài khoản cho trẻ.

**Cấu hình cơ bản:** một laptop của cô nối TV bằng HDMI; ba iPad/máy tính bảng, mỗi đội một thiết bị; tất cả mở cùng một địa chỉ web. HDMI được ưu tiên vì ổn định, không chiếm thêm băng thông Wi-Fi như truyền hình ảnh không dây.

## 2. Luật chơi sau khi xác nhận

Đã xác nhận: có 3 iPad cho 3 đội, mỗi đội một chữ cố định và dùng chung một vườn. Các quy tắc phụ như xử lý kéo sai và thời gian chơi là đề xuất mặc định:

- Có đúng ba đội; mỗi đội chỉ có một thiết bị điều khiển tại một thời điểm.
- Phân công cố định: đội 1 tìm chữ I, đội 2 tìm chữ T, đội 3 tìm chữ L. Không có thao tác đổi chữ giữa các đội trong bản đầu.
- Ba cây đều có táo mang chữ I, T, L trộn lẫn. Không dùng quy tắc “mỗi cây một chữ”, vì trẻ sẽ chỉ cần nhớ vị trí cây.
- Mỗi đội nhìn thấy cùng vườn táo gồm 30 quả: 10 quả I, 10 quả T, 10 quả L. Mỗi quả có mã định danh riêng và chỉ được thu hoạch một lần trong lượt.
- Trẻ kéo quả đúng chữ của đội vào giỏ: cộng một quả, bộ đếm tăng từ 0/10 đến 10/10. Táo biến mất khỏi cả màn hình cô và các máy học sinh sau khi hệ thống chấp nhận.
- Kéo nhầm chữ hoặc thả ngoài giỏ: táo về vị trí cũ, không trừ điểm. Cô có thể bật gợi ý cho trẻ thử lại.
- Khi cả ba đội đạt 10/10, tổng cộng 30 quả đã được hái và cả ba cây không còn quả nào.
- Đội đạt 10/10 hoàn thành; giỏ đội đó ngừng nhận quả. Mặc định các đội còn lại tiếp tục, đến khi cả ba hoàn thành hoặc cô kết thúc.
- Bản đầu không giới hạn thời gian, không loại đội. Có thể thêm chế độ thi đua sau khi thử trong lớp.

**Lý do chọn cách này:** mỗi đội luôn có đủ 10 quả hợp lệ, không bị đội khác lấy hết chữ cần tìm. Vẫn có trải nghiệm vườn chung và kết quả đồng bộ trên TV. Nếu muốn tất cả cùng tranh một loại táo, cần đổi số lượng, luật phân phối và xử lý tranh quả.

## 3. Một đường link, kết nối đơn giản

Ví dụ minh họa: `https://ten-game.pages.dev` — địa chỉ thực tế sẽ có sau khi triển khai.

### Luồng của cô

1. Mở link → chọn **Giáo viên**.
2. Xác thực quyền giáo viên bằng tài khoản đã cấu hình. Phiên đăng nhập được ghi nhớ trên laptop để các buổi sau ít thao tác.
3. Chọn **Tạo lớp chơi**; hệ thống tạo mã phòng ngắn và hiển thị mã QR.
4. TV hiển thị ba thẻ đội, trạng thái kết nối và thiết bị đã sẵn sàng.
5. Cô kiểm tra đủ đội → chọn **Bắt đầu** → đếm ngược 3, 2, 1.

### Luồng của học sinh

1. Mở đúng link → chọn **Học sinh** → nhập mã phòng đang chiếu trên TV.
2. Chọn một đội còn trống qua thẻ màu và linh vật; đội đã có người bị khóa ngay.
3. Chạm **Sẵn sàng**. Đây đồng thời là thao tác cho phép trình duyệt phát âm thanh.
4. Chờ cô bắt đầu, sau đó kéo táo vào giỏ của đội mình.

**QR là lối tắt tùy chọn:** trỏ về cùng website kèm mã phòng để bỏ bước nhập mã. Nếu “một link duy nhất” được hiểu là URL phải giống hệt trên mọi máy, chỉ dùng link gốc và nhập mã phòng; không bắt buộc QR riêng.

Không tự ghép học sinh theo mạng Wi-Fi: nhiều lớp có thể dùng cùng Wi-Fi. Mã phòng xác định đúng lớp. Không cần nhập địa chỉ IP, cài ứng dụng hay mở cổng mạng.

## 4. Màn hình giáo viên và TV

### Trong lượt chơi

```text
        VƯỜN TÁO CHỮ CÁI       [Mã phòng] [Kết nối]
             Cây 1          Cây 2          Cây 3
           Táo I/T/L      Táo I/T/L      Táo I/T/L

          Giỏ đội 1        Giỏ đội 2       Giỏ đội 3
        Thỏ • Tìm I      Gấu • Tìm T     Mèo • Tìm L
            3/10            5/10            2/10

       [Tạm dừng] [Âm thanh] [Tùy chọn / Kết thúc]
```

- Hình ảnh ưu tiên khung ngang 16:9; chữ trên táo phải đọc được từ cuối lớp.
- Mỗi lần kéo thành công trên iPad, màn hình TV phát hoạt cảnh quả táo tương ứng bay từ vị trí trên cây xuống đúng giỏ, rồi hiện điểm đã được xác nhận.
- TV trình diễn kết quả thu hoạch; không cần truyền mọi chuyển động ngón tay qua mạng. Cách này giảm giật và giảm dữ liệu.
- Khi ba đội cùng ghi điểm, các hoạt cảnh có thể chạy song song theo từng giỏ; số điểm luôn lấy từ trạng thái đã xác nhận.
- Có chế độ trình chiếu để thu gọn thanh điều khiển. Cô vẫn thoát được để tạm dừng.
- Có nút **Chơi lại**, **Kết thúc**, **Giải phóng đội**; các thao tác xóa tiến độ cần xác nhận rõ.

## 5. Màn hình iPad/máy tính bảng

```text
           ĐỘI THỎ • HÃY TÌM CHỮ I
           Cây 1      Cây 2      Cây 3
             Các quả táo có chữ lớn

                    GIỎ ĐỘI THỎ
                       3/10
```

- Vẫn có ba cây, chỉ hiển thị một giỏ của đội đang chơi.
- Ưu tiên dùng ngang; nếu để dọc vẫn chơi được, có gợi ý xoay máy nhưng không chặn bắt buộc.
- Táo có vùng chạm tối thiểu khoảng 64 × 64 CSS px, tăng lên nếu diện tích cho phép; không xếp các vùng chạm chồng nhau.
- Giỏ có vùng nhận thả rộng hơn hình vẽ một chút; khi táo đến gần thì giỏ sáng nhẹ để trẻ biết có thể thả.
- Không yêu cầu kéo chính xác vào tâm giỏ. Có thể dùng cách thay thế: **chạm táo → chạm giỏ**, hỗ trợ trẻ còn khó kéo thả.
- Mỗi máy chỉ xử lý một quả đang kéo; bỏ qua ngón tay thứ hai để tránh thao tác nhầm.
- Chặn cuộn trang và chọn chữ trong khu vực chơi; nút điều khiển vẫn hoạt động bình thường.
- Sau khi thả, quả tạm ở trạng thái “đang gửi”; chỉ tăng bộ đếm khi máy chủ chấp nhận. Nếu không thành công, táo quay về.

## 6. Mỹ thuật và chữ cái

- Phong cách tranh 2D sáng, mềm mại, thân thiện; cây và giỏ bo tròn, không cần đồ họa 3D nặng.
- Nền trời xanh nhạt, cỏ xanh dịu, táo đỏ; chữ trên táo đặt trên miếng nền sáng để dễ đọc.
- Đội phân biệt bằng **màu + linh vật + tên**, không chỉ dựa vào màu.
- Chữ I, T, L dùng bộ chữ được giáo viên duyệt. Đặc biệt kiểm tra chữ I in hoa không bị nhìn nhầm thành l thường hoặc số 1.
- Chữ trên quả nên là chữ thật hoặc SVG được dựng có kiểm soát; không để công cụ tạo tranh tự vẽ chữ.
- Nội dung hướng dẫn dùng phông có đủ dấu tiếng Việt, nét rõ. Không dùng phông trang trí cho chữ trẻ cần học.
- Nút chính tối thiểu 56 px chiều cao; học sinh không cần đọc đoạn văn để chơi.
- Chỉ hiển thị 30 quả nếu vẫn đảm bảo vùng chạm trên thiết bị nhỏ nhất. Nếu quá chật, dùng cơ chế xuất hiện theo đợt và bảo đảm tổng mỗi chữ vẫn đủ 10 quả; chốt cách này sau thử nghiệm mẫu.

## 7. Âm thanh và VFX

| Tình huống | Âm thanh | Hiệu ứng hình ảnh |
|---|---|---|
| Chọn táo | Tiếng bật nhẹ | Táo lớn nhẹ, nổi lên trên |
| Đưa vào vùng giỏ | Không bắt buộc | Viền giỏ sáng dịu |
| Hái đúng | Tiếng “ting” ngắn | Táo vào giỏ, sao nhỏ, bộ đếm nảy nhẹ |
| Chọn sai | Lời nhắc nhẹ tùy chọn | Táo về cây, nhấn lại chữ mục tiêu |
| Hoàn thành 10/10 | Vỗ tay ngắn | Giỏ sáng, pháo giấy 1–2 giây |
| Cả lớp hoàn thành | Nhạc chúc mừng ngắn | Ba đội cùng nhận huy hiệu |

- Mặc định âm thanh chính phát trên laptop/TV; iPad chỉ có phản hồi rất nhẹ hoặc tắt để lớp không bị nhiều âm thanh chồng nhau.
- Có nút bật/tắt, chỉnh âm lượng, tắt nhạc nền riêng. Nhạc nền mặc định tắt.
- Nếu thu âm đọc chữ, dùng cách phát âm mà giáo viên lựa chọn và duyệt trước.
- iPad Safari thường cần một lần chạm để mở âm thanh; dùng nút “Sẵn sàng”, đồng thời cho cô nút thử tiếng trước giờ học.
- Hoạt cảnh thông thường khoảng 150–450 ms; không nhấp nháy, không che chữ và không khóa thao tác trong lúc ăn mừng.
- Có lựa chọn giảm chuyển động; dùng tài nguyên tự làm hoặc có giấy phép phù hợp, lưu kèm thông tin nguồn.

## 8. Đồng bộ và xử lý tình huống thực tế

Máy chủ giữ trạng thái chính thức. Máy học sinh gửi yêu cầu “đội này thu hoạch quả này”, không tự gửi số điểm muốn nhận.

### Trạng thái cần lưu

- Phòng: mã phòng, giáo viên sở hữu, trạng thái chờ/đang chơi/tạm dừng/kết thúc, mã lượt hiện tại.
- Đội: tên, chữ mục tiêu, thiết bị đang giữ chỗ, kết nối, điểm và trạng thái hoàn thành.
- Táo: mã quả, chữ, cây, vị trí, đội đã thu hoạch nếu có.
- Sự kiện thu hoạch: mã yêu cầu duy nhất, mã lượt, mã quả, đội, thời điểm và thứ tự xác nhận.

### Quy tắc bắt buộc

1. **Không chọn trùng đội:** giữ chỗ bằng thao tác nguyên tử ở máy chủ; nếu hai máy cùng chọn, chỉ một máy thành công, máy kia được yêu cầu chọn đội khác.
2. **Không cộng điểm hai lần:** mỗi quả chỉ thu hoạch một lần; yêu cầu gửi lại cùng mã trả về kết quả cũ. Máy chủ kiểm tra đúng phòng, đúng lượt, đúng đội, đúng chữ và lượt còn mở.
3. **Không nhận lệnh cũ:** khi chơi lại, tạo mã lượt mới; lệnh từ lượt trước bị từ chối.
4. **Tạm dừng thực sự:** máy chủ từ chối yêu cầu thu hoạch mới khi đã tạm dừng. Yêu cầu được xác nhận trước đó vẫn được phản ánh chính xác.
5. **Mất mạng học sinh:** báo “Đang kết nối lại”, ngừng nhận thao tác mới; khi trở lại lấy trạng thái mới nhất và đối soát yêu cầu chưa rõ kết quả. Không âm thầm cộng điểm khi đang offline.
6. **Tải lại trang:** thiết bị dùng mã khôi phục phiên được lưu cục bộ để xin nhận lại đội. Mã này là thông tin bí mật của phiên, không chỉ là tên đội.
7. **Không tự nhường đội vì mất mạng ngắn:** giữ chỗ cho thiết bị cũ; cô có thể giải phóng đội để đổi máy. Đội có thiết bị điều khiển mới thì phiên cũ không được gửi lệnh nữa.
8. **Cô mất kết nối:** tạm dừng nhận lượt mới khi hết thời hạn tín hiệu duy trì của cô; ngưỡng đề xuất 10–15 giây, cần thử nghiệm. Khi nối lại, cô chọn tiếp tục. Mất mạng tức thời có thể chưa dừng ngay trong khoảng ngưỡng này.
9. **TV không phát hoạt cảnh tồn đọng hàng loạt:** sau khi tải lại, khôi phục trạng thái hiện tại; chỉ phát sự kiện mới, chống phát lặp theo mã sự kiện.

## 9. Công nghệ đề xuất

### Phương án ưu tiên: web nhẹ + dịch vụ đồng bộ có gói miễn phí

| Thành phần | Đề xuất | Mục đích |
|---|---|---|
| Giao diện | TypeScript + Vite; React nếu đội phát triển quen dùng | Trang giáo viên, học sinh và phòng chờ |
| Đồ họa | SVG/ảnh WebP + CSS animation | Hình rõ, tải nhẹ, phù hợp 30 quả |
| Kéo thả | Pointer Events với xử lý touch | Hoạt động trên chuột và màn hình cảm ứng |
| Website | Cloudflare Pages, địa chỉ phụ miễn phí | Phục vụ web qua HTTPS |
| Dữ liệu và đồng bộ | Supabase Postgres + Realtime | Trạng thái phòng, kết quả và thông báo cập nhật |
| Xác thực | Supabase Auth cho cô; phiên ẩn danh cho học sinh | Phân quyền mà trẻ không phải đăng ký |
| Âm thanh | Tệp nén tải cùng web, phát qua Web Audio/HTML Audio | Phản hồi nhanh, không cần dịch vụ đọc chữ trả phí |

Khi triển khai phải kiểm tra hỗ trợ phiên ẩn danh, cấu hình chống lạm dụng và hạn mức gói đang dùng. Nút “Giáo viên” chỉ là chọn giao diện, không thay thế xác thực quyền điều khiển.

Các thao tác giữ đội, thu hoạch và điều khiển lượt chạy trong hàm giao dịch ở cơ sở dữ liệu; cấu hình quyền truy cập theo phòng và phiên. Không đặt khóa quản trị trong mã web. Realtime truyền thay đổi; sau kết nối lại luôn đọc ảnh chụp trạng thái đầy đủ để tránh bỏ sót sự kiện.

### Miễn phí được hiểu thế nào?

- Có thể hướng đến chi phí vận hành 0 đồng cho quy mô một lớp bằng gói miễn phí và tên miền phụ của nhà cung cấp.
- Đây là phương án kỹ thuật dự kiến; chưa kiểm tra điều khoản, hạn mức, cơ chế ngủ hoặc chính sách miễn phí hiện hành của các nhà cung cấp trong tài liệu này.
- Trước khi triển khai cần đối chiếu số kết nối đồng thời, lượng thông báo, lưu trữ, băng thông, yêu cầu kích hoạt và khả năng dùng trong môi trường trường học.
- Không hứa miễn phí vô thời hạn hoặc hoạt động không giới hạn. Tên miền riêng là tùy chọn có phí; công thiết kế/lập trình không nằm trong chi phí hosting.
- Nên mở phòng, kiểm tra kết nối và thử một lượt trước tiết học; dọn phòng cũ theo chính sách lưu trữ.

### Phương án dự phòng khi Internet của trường không ổn định

Chạy web và máy chủ đồng bộ ngay trên laptop, các máy kết nối cùng Wi-Fi/router nội bộ. Không cần Internet sau khi chuẩn bị tài nguyên, nhưng cần cấu hình địa chỉ nội bộ, tường lửa và điểm truy cập; link truy cập khác bản online. Đây là phiên bản dự phòng bổ sung, không phải chức năng offline tự có của web online. Không chọn làm bản đầu vì khó thiết lập hơn cho cô.

## 10. Tải nhanh và hiệu năng

- Không dùng video nền, thư viện game nặng hoặc ảnh độ phân giải quá cao.
- Mục tiêu gói tải ban đầu không quá khoảng 2 MB nén; âm thanh phụ và màn ăn mừng tải sau. Đây là ngân sách cần đo khi có sản phẩm.
- Tự lưu phông cần thiết, ảnh và âm thanh để giảm phụ thuộc nhiều website bên ngoài.
- Lưu đệm tài nguyên tĩnh; tải sẵn tài nguyên của lượt trước khi bật “Sẵn sàng”. Không coi bộ nhớ đệm là khả năng chơi nhiều máy không có mạng.
- Chỉ gửi sự kiện thu hoạch và thay đổi phòng, không gửi tọa độ kéo liên tục.
- Dùng animation transform/opacity, giới hạn hạt VFX; kiểm tra trên iPad yếu nhất sẽ dùng thật.
- Đề xuất mục tiêu: vào màn chọn vai trò trong 3 giây với mạng ổn định khoảng 10 Mbps; phản hồi kéo tại máy dưới 100 ms; TV cập nhật trong 500 ms trên mạng lớp ổn định. Đây là mục tiêu nghiệm thu theo điều kiện đo, không phải cam kết trong mọi mạng.

## 11. Phạm vi bản đầu

**Cần có:** một link, hai vai trò, mã phòng, ba đội không trùng, ba cây, chữ I/T/L, một giỏ mỗi máy học sinh, ba giỏ trên TV, 10 quả/đội, đồng bộ, âm thanh/VFX cơ bản, tạm dừng, chơi lại, khôi phục kết nối và đổi thiết bị do cô điều khiển.

**Để sau:** nhiều bộ chữ tùy biến, chế độ tranh táo, nhiều máy cùng một đội, đồng hồ thi đua, báo cáo nhiều buổi, trang quản trị trường, thư viện trò chơi. Không thu tên hoặc ảnh trẻ trong bản đầu; chỉ dùng tên đội.

## 12. Lộ trình thực hiện tham khảo

Ước lượng cho một lập trình viên web có kinh nghiệm, dùng tranh 2D đơn giản và chưa có tài nguyên sẵn. Tổng khoảng 8–12 ngày làm việc sau khi chốt luật; điều chỉnh sau khi xem thiết bị và yêu cầu mỹ thuật.

| Giai đoạn | Thời lượng | Kết quả cần duyệt |
|---|---|---|
| Chốt luật và khảo sát thiết bị/mạng | 0,5–1 ngày | Bộ quy tắc và tiêu chí nghiệm thu |
| Phác thảo giao diện + mẫu kéo thả | 1–2 ngày | Chơi thử một máy trên iPad, đọc thử trên TV |
| Phòng chơi và đồng bộ | 2–3 ngày | Một laptop + ba máy chơi cùng lúc, không trùng đội/điểm |
| Hoàn thiện tranh, tiếng, VFX | 1–2 ngày | Một lượt chơi hoàn chỉnh |
| Kiểm thử, sửa lỗi, triển khai | 2–3 ngày | Link sử dụng, hướng dẫn một trang, buổi thử lớp |
| Dự phòng điều chỉnh | Khoảng 1 ngày | Sửa theo quan sát thực tế |

Các khoảng có thể chồng lấn; không cộng máy móc thành cam kết ngày bàn giao. Mốc quan trọng nhất là thử kéo thả trên thiết bị thật trước khi đầu tư toàn bộ mỹ thuật.

## 13. Tiêu chí nghiệm thu

- Một laptop hiển thị trên TV và ba máy học sinh vào đúng phòng từ cùng website; trẻ không cần tài khoản.
- Hai máy chọn cùng một đội đồng thời: chỉ một máy giữ được đội.
- Màn cô có ba cây và ba giỏ; mỗi máy trẻ có ba cây và chỉ giỏ của mình.
- Thu hoạch đúng: táo biến mất trên mọi máy, bay vào đúng giỏ trên TV, điểm tăng đúng một lần.
- Thu hoạch sai/thả hụt: không cộng điểm, hướng dẫn nhẹ, thử lại được.
- Cả ba đội đều có đủ 10 quả hợp lệ để đạt 10/10; không vượt quá 10/10.
- Gửi lặp yêu cầu, kéo nhiều ngón, tải lại hoặc chơi lại không làm cộng điểm sai.
- Thử mất mạng một máy, mất mạng máy cô, đổi thiết bị và khôi phục; kết quả các máy thống nhất sau nối lại.
- Tạm dừng ngăn thu hoạch mới; lệnh cũ không ảnh hưởng lượt mới.
- Âm thanh hoạt động sau thao tác chạm trên Safari iPad và Chrome Android; tắt tiếng không ảnh hưởng luật chơi.
- Trẻ thao tác được bằng kéo thả và phương án chạm-chạm; vùng chơi không tự cuộn.
- Kiểm thử một buổi mô phỏng tối thiểu 30 phút trên thiết bị/mạng thực tế; đo tải trang và độ trễ theo mục tiêu ở trên.
- Giáo viên đọc được chữ từ vị trí xa nhất dự kiến trong lớp và tự tạo lại phòng bằng hướng dẫn ngắn.

## 14. Nội dung đã chốt và các điểm có thể tinh chỉnh

### Đã chốt theo phản hồi

1. Có **3 đội và 3 iPad**, mỗi đội một iPad điều khiển; các bé trong đội có thể luân phiên thao tác.
2. Chữ của đội cố định: **đội 1 = I, đội 2 = T, đội 3 = L**.
3. Dùng chung một vườn: quả được hái biến mất khỏi cây trên màn hình cô và tất cả iPad. Khi ba đội đều thu đủ 10 quả, cả vườn hết 30 quả.
4. Mỗi thiết bị chỉ chọn được một đội còn trống; không có hai iPad điều khiển cùng đội trong bản đầu.

### Mặc định đề xuất cho bản mẫu

- Các đội tiếp tục chơi đến khi cả ba hoàn thành; chưa dùng đồng hồ đếm ngược.
- Dùng chữ I/T/L in hoa như mô tả; mẫu chữ cần cô duyệt khi xem giao diện.
- Ba cây trộn chữ để trẻ nhận diện chữ thay vì chỉ nhớ vị trí. Tổng cả vườn có 10 quả mỗi chữ; không bắt buộc mỗi cây ứng với một đội.
- Thu hoạch sai không trừ điểm; táo quay về cây.

### Thông tin nên bổ sung trước khi thử trong lớp

- Độ tuổi của trẻ và mẫu chữ/cách phát âm nhà trường đang dùng.
- Chất lượng Wi-Fi/Internet, đời iPad và khả năng nối laptop với TV bằng HDMI.

Những thông tin này giúp điều chỉnh kích thước chữ, độ khó và kiểm thử; không cản trở việc phác thảo bản mẫu theo luật đã chốt.
