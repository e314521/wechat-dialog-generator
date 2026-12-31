Java.perform(function () {
    var WindowManagerGlobal = Java.use("android.view.WindowManagerGlobal");
    var ViewGroup = Java.use("android.view.ViewGroup");
    var Paint = Java.use("android.graphics.Paint");
    var PaintStyle = Java.use("android.graphics.Paint$Style");
    var Color = Java.use("android.graphics.Color");
    var JavaObject = Java.use("java.lang.Object");
    var TextPaint = Java.use("android.text.TextPaint");

    // 1. 初始化专门画文字边框的红色画笔
    var borderPaint = Paint.$new();
    borderPaint.setStyle(PaintStyle.STROKE.value);
    borderPaint.setColor(Color.RED.value);
    borderPaint.setStrokeWidth(2.0);
    borderPaint.setAntiAlias(true);

    // 2. Hook ViewGroup.drawChild，在绘制 MMNeat7extView 子控件后紧接着在其上方叠加画框
    ViewGroup.drawChild.implementation = function (canvas, child, drawingTime) {
        var result = this.drawChild(canvas, child, drawingTime);

        if (child && child.getVisibility() === 0) {
            var clsName = Java.cast(child, JavaObject).getClass().getName();
            if (clsName.indexOf("Neat") !== -1 || clsName.indexOf("7ext") !== -1) {
                var left = child.getLeft();
                var top = child.getTop();
                var right = child.getRight();
                var bottom = child.getBottom();

                // 扣除控件自身的 Padding，算出纯文字排版区域的精确边界
                var textLeft = left + child.getPaddingLeft();
                var textTop = top + child.getPaddingTop();
                var textRight = right - child.getPaddingRight();
                var textBottom = bottom - child.getPaddingBottom();

                // 画出文字纯内容区域的红色矩形边框
                canvas.drawRect(textLeft, textTop, textRight, textBottom, borderPaint);
            }
        }
        return result;
    };

    // 3. 扫描当前屏幕上的 MMNeat7extView，打印字号/尺寸并强制触发父容器重绘
    function scanAndInvalidate(view) {
        if (!view || view.getVisibility() !== 0 || view.getWidth() <= 0) return;

        var clsName = Java.cast(view, JavaObject).getClass().getName();
        if (clsName.indexOf("Neat") !== -1 || clsName.indexOf("7ext") !== -1) {
            var textW = view.getWidth() - view.getPaddingLeft() - view.getPaddingRight();
            var textH = view.getHeight() - view.getPaddingTop() - view.getPaddingBottom();
            console.log("==================================================");
            console.log("[+] 描绘文字边框: " + clsName);
            console.log("    控件总宽高: " + view.getWidth() + " x " + view.getHeight() + " px");
            console.log("    纯文字区域宽高: " + textW + " x " + textH + " px");
            console.log("    内边距 (L/T/R/B): " + view.getPaddingLeft() + ", " + view.getPaddingTop() + ", " + view.getPaddingRight() + ", " + view.getPaddingBottom() + " px");

            // 顺便读取内部 TextPaint 的字号
            var c = Java.cast(view, JavaObject).getClass();
            while (c && c.getName() !== "android.view.View") {
                var fields = c.getDeclaredFields();
                for (var i = 0; i < fields.length; i++) {
                    if (fields[i].getType().getName() === "android.text.TextPaint") {
                        fields[i].setAccessible(true);
                        var tp = Java.cast(fields[i].get(view), TextPaint);
                        if (tp) {
                            console.log("    内部字号 (getTextSize): " + tp.getTextSize() + " px");
                        }
                    }
                }
                c = c.getSuperclass();
            }

            // 触发父容器重绘以立即显示红框
            var parent = view.getParent();
            if (parent) {
                Java.cast(parent, ViewGroup).invalidate();
            }
        }

        if (ViewGroup.class.isInstance(view)) {
            var group = Java.cast(view, ViewGroup);
            for (var i = 0; i < group.getChildCount(); i++) {
                scanAndInvalidate(group.getChildAt(i));
            }
        }
    }

    Java.scheduleOnMainThread(function () {
        var wmg = WindowManagerGlobal.getInstance();
        var rootNames = wmg.getViewRootNames();
        for (var i = 0; i < rootNames.length; i++) {
            scanAndInvalidate(wmg.getRootView(rootNames[i]));
        }
    });
});
