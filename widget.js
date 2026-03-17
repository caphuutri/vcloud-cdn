// widget.js - VCLOUD AI SaaS Chatbot (Phiên bản Dynamic UI & White-label)
(function(){
    // 1. Khởi tạo & Lấy cấu hình cơ bản
    const s = document.currentScript; if(!s) return;
    const botId = s.getAttribute('data-bot-id'); if(!botId) return;
    const apiUrl = "https://api.vcloud.vn/api.php";
    
    // 2. Quản lý Session Trình duyệt (Tự động xóa sau 24h)
    let sk = 'saas_sess_'+botId, data = localStorage.getItem(sk), uid = null;
    if(data) { try { let p = JSON.parse(data); if(Date.now() - p.ts > 86400000) localStorage.removeItem(sk); else uid = p.id; } catch(e){} }
    if(!uid) { uid = 'sess_'+Date.now() + '_' + Math.random().toString(36).substr(2, 9); localStorage.setItem(sk, JSON.stringify({id: uid, ts: Date.now()})); }

    // 3. FETCH CẤU HÌNH GIAO DIỆN TỪ SERVER (Tên, Màu, Avatar, White-label)
    fetch(apiUrl + '?action=get_config&bot_uid=' + botId)
    .then(r => r.json())
    .then(config => {
        if(config.status !== 'success') return; // Bot không tồn tại thì ẩn luôn

        const botName = config.name || 'Trợ lý AI';
        const themeColor = config.color || '#0e5077';
        const avatarUrl = config.avatar || 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png';

        // Xây dựng Footer Bản quyền (Chèn Logo nếu có)
        let footerHtml = '';
        if (config.company_logo) {
            footerHtml = `<div style="text-align:center; padding:8px 10px; font-size:11px; color:#94a3b8; background:#f8fafc; border-top:1px solid #e2e8f0; display:flex; justify-content:center; align-items:center; gap:6px;">
                <img src="${config.company_logo}" style="height:14px; object-fit:contain; border-radius:2px;">
                <span>${config.copyright}</span>
            </div>`;
        } else {
            footerHtml = `<div style="text-align:center; padding:8px; font-size:11px; color:#94a3b8; background:#f8fafc; border-top:1px solid #e2e8f0;">
                ${config.copyright}
            </div>`;
        }

        // Xây dựng HTML Giao diện
        document.body.insertAdjacentHTML('beforeend', `
            <div style="position:fixed; bottom:20px; right:20px; z-index:999999; font-family:'Segoe UI', Arial, sans-serif;">
                
                <div id="vcloud-chatbox" style="display:none; width:360px; height:550px; background:#fff; border-radius:15px; box-shadow:0 15px 50px rgba(0,0,0,0.2); flex-direction:column; overflow:hidden; border: 1px solid #e2e8f0; transition: all 0.3s ease;">
                    
                    <div style="background:${themeColor}; color:#fff; padding:15px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;" onclick="document.getElementById('vcloud-chatbox').style.display='none'">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <img src="${avatarUrl}" style="width:35px; height:35px; border-radius:50%; object-fit:cover; border:2px solid #fff; background:#fff;">
                            <div>
                                <div style="font-weight:bold; font-size:15px; line-height:1.2;">${botName}</div>
                                <div style="font-size:11px; display:flex; align-items:center; gap:4px;"><span style="width:8px; height:8px; background:#22c55e; border-radius:50%; display:inline-block;"></span> Đang hoạt động</div>
                            </div>
                        </div>
                        <span style="font-size:24px;">×</span>
                    </div>
                    
                    <div id="vcloud-msgs" style="flex:1; padding:15px; overflow-y:auto; display:flex; flex-direction:column; gap:12px; background:#f8fafc; font-size:14px; line-height:1.5;"></div>
                    
                    <div style="padding:10px; background:#fff; border-top:1px solid #ddd; display:flex; gap:8px;">
                        <input type="text" id="vcloud-inp" placeholder="Nhập tin nhắn..." autocomplete="off" style="flex:1; padding:12px 15px; border:1px solid #cbd5e1; border-radius:25px; outline:none; font-family:inherit;">
                        <button id="vcloud-btn" style="background:${themeColor}; color:#fff; border:none; width:44px; height:44px; border-radius:50%; cursor:pointer; display:flex; justify-content:center; align-items:center; transition: opacity 0.2s;">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                        </button>
                    </div>
                    
                    ${footerHtml}
                </div>

                <button id="vcloud-toggle-btn" onclick="document.getElementById('vcloud-chatbox').style.display='flex'; document.getElementById('vcloud-inp').focus();" style="width:65px; height:65px; border-radius:50%; background:${themeColor}; color:#fff; border:none; cursor:pointer; float:right; margin-top:15px; box-shadow:0 4px 15px rgba(0,0,0,0.3); display:flex; justify-content:center; align-items:center; transition: transform 0.2s;">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </button>
            </div>
        `);

        // 4. LOGIC XỬ LÝ GỬI/NHẬN TIN NHẮN
        const inp = document.getElementById('vcloud-inp'), btn = document.getElementById('vcloud-btn'), box = document.getElementById('vcloud-msgs');
        
        // Hàm render tin nhắn
        function addMsg(txt, isUser) { 
            let html = '';
            if (isUser) {
                html = `<div style="align-self:flex-end; background:${themeColor}; color:#fff; padding:12px 15px; border-radius:15px 15px 2px 15px; max-width:80%; word-break:break-word; box-shadow:0 1px 2px rgba(0,0,0,0.1);">${txt}</div>`;
            } else {
                html = `
                <div style="display:flex; gap:8px; align-self:flex-start; max-width:90%;">
                    <img src="${avatarUrl}" style="width:30px; height:30px; border-radius:50%; object-fit:cover; flex-shrink:0; border: 1px solid #e2e8f0; background: #fff;">
                    <div style="background:#fff; color:#1e293b; padding:12px 15px; border-radius:15px 15px 15px 2px; border:1px solid #e2e8f0; word-break:break-word; box-shadow:0 1px 2px rgba(0,0,0,0.05);">${txt}</div>
                </div>`;
            }
            box.innerHTML += html; 
            box.scrollTop = box.scrollHeight; 
        }
        
        // Gửi lời chào tự động khi load xong
        addMsg(`Dạ chào anh/chị! Em là <b>${botName}</b>. Em có thể giúp gì cho anh/chị hôm nay ạ?`, false);

        // Hàm gọi API
        function send() {
            const txt = inp.value.trim(); if(!txt) return;
            
            // Khóa input tránh spam
            inp.disabled = btn.disabled = true; 
            btn.style.opacity = '0.7';
            
            addMsg(txt, true); 
            inp.value = '';
            
            // Hiển thị trạng thái Typing
            const typId = 'typ_'+Date.now(); 
            box.innerHTML += `<div id="${typId}" style="align-self:flex-start; margin-left:38px; color:#94a3b8; font-size:12px; font-style:italic;">Đang trả lời...</div>`; 
            box.scrollTop = box.scrollHeight;
            
            let fd = new FormData(); 
            fd.append('action','chat'); 
            fd.append('bot_uid',botId); 
            fd.append('chat_session_id',uid); 
            fd.append('message',txt);
            
            fetch(apiUrl, {method:'POST', body:fd})
            .then(r => r.json())
            .then(d => {
                document.getElementById(typId).remove(); 
                addMsg(d.reply || "Lỗi phản hồi từ máy chủ", false);
            })
            .catch(e => {
                document.getElementById(typId).remove(); 
                addMsg("Mất kết nối với máy chủ AI. Vui lòng thử lại.", false);
            })
            .finally(() => { 
                // Mở khóa input
                inp.disabled = btn.disabled = false; 
                btn.style.opacity = '1';
                inp.focus(); 
            });
        }
        
        // Lắng nghe sự kiện click và phím Enter
        btn.onclick = send; 
        inp.onkeypress = e => { if(e.key === 'Enter') send(); };
    });
})();