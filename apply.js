const nodemailer = require('nodemailer');
const formidable = require('formidable');
const fs = require('fs');
const path = require('path');

// QQ 邮箱 SMTP 配置
const transporter = nodemailer.createTransport({
    host: 'smtp.qq.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.QQ_EMAIL,
        pass: process.env.QQ_AUTH_CODE
    }
});

module.exports = async (req, res) => {
    // 设置 CORS 头
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
    }

    try {
        // 使用 formidable 解析 multipart/form-data
        const form = new formidable.IncomingForm({
            uploadDir: '/tmp',
            keepExtensions: true,
            multiples: true
        });

        const [fields, files] = await form.parse(req);

        const {
            name,
            phone,
            major,
            school,
            email,
            jobTitle
        } = fields;

        // 准备邮件内容
        const mailOptions = {
            from: process.env.QQ_EMAIL,
            to: process.env.TARGET_EMAIL || process.env.QQ_EMAIL,
            subject: `【简历投递】${jobTitle} - ${name}`,
            html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1d1d1f; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .header h2 { margin: 0; font-size: 18px; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .info-row { margin-bottom: 12px; }
        .label { font-weight: 600; color: #666; display: inline-block; width: 80px; }
        .value { color: #1d1d1f; }
        .divider { border-top: 1px solid #ddd; margin: 20px 0; }
        .footer { margin-top: 20px; font-size: 12px; color: #999; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>📨 新的简历投递</h2>
        </div>
        <div class="content">
            <div class="info-row">
                <span class="label">职位：</span>
                <span class="value">${jobTitle}</span>
            </div>
            <div class="info-row">
                <span class="label">姓名：</span>
                <span class="value">${name}</span>
            </div>
            <div class="info-row">
                <span class="label">手机号：</span>
                <span class="value">${phone}</span>
            </div>
            <div class="info-row">
                <span class="label">专业：</span>
                <span class="value">${major}</span>
            </div>
            <div class="info-row">
                <span class="label">学校：</span>
                <span class="value">${school}</span>
            </div>
            <div class="info-row">
                <span class="label">邮箱：</span>
                <span class="value">${email}</span>
            </div>
            <div class="divider"></div>
            <div class="footer">
                投递时间：${new Date().toLocaleString('zh-CN')}
            </div>
        </div>
    </div>
</body>
</html>
            `,
            attachments: []
        };

        // 添加简历附件
        if (files.resume && files.resume[0]) {
            const resumeFile = files.resume[0];
            mailOptions.attachments.push({
                filename: resumeFile.originalFilename || 'resume.pdf',
                path: resumeFile.filepath
            });
        }

        // 添加其他附件
        if (files.attachment && files.attachment[0]) {
            const attachmentFile = files.attachment[0];
            mailOptions.attachments.push({
                filename: attachmentFile.originalFilename || 'attachment.pdf',
                path: attachmentFile.filepath
            });
        }

        // 发送邮件
        await transporter.sendMail(mailOptions);

        // 清理临时文件
        if (files.resume && files.resume[0]) {
            fs.unlink(files.resume[0].filepath, () => {});
        }
        if (files.attachment && files.attachment[0]) {
            fs.unlink(files.attachment[0].filepath, () => {});
        }

        res.status(200).json({
            success: true,
            message: '简历投递成功！'
        });

    } catch (error) {
        console.error('发送邮件失败:', error);
        res.status(500).json({
            success: false,
            message: '投递失败，请稍后重试',
            error: error.message
        });
    }
};
