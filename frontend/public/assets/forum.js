const copyButton = document.getElementById("copy-template");
const statusMessage = document.getElementById("copy-status");
const draft = new URL(document.getElementById("compose").href);
const template = [
  "收件人：" + draft.pathname,
  "主题：" + draft.searchParams.get("subject"),
  "",
  draft.searchParams.get("body"),
].join("\r\n");
let resetFeedback;

copyButton.addEventListener("click", async () => {
  clearTimeout(resetFeedback);
  try {
    await navigator.clipboard.writeText(template);
    copyButton.textContent = "已复制";
    statusMessage.textContent = "收件人、主题和正文已复制。";
  } catch {
    document.getElementById("mail-template").open = true;
    const range = document.createRange();
    range.selectNodeContents(document.getElementById("mail-text"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = "请手动复制";
    statusMessage.textContent = "邮件模板已选中，可使用系统复制命令。";
  }
  resetFeedback = setTimeout(() => {
    copyButton.textContent = "复制模板";
    statusMessage.textContent = "";
  }, 3000);
});
document.documentElement.classList.add("has-copy-template");
