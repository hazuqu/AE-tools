// Ctrl+D 置き換え用。AE標準の複製を実行し、複製されたレイヤーを纏めて選択し直す。

// 触る値
var REPOINT_EXPRESSIONS = true;      // 複製内のレイヤーを指す式を、複製側へ張り替えるか
var RENAME_SAME_NAME = "referenced"; // 元と同名のままの複製を改名する条件。referenced | always | never
var STACK_DUPLICATES = "aboveTop";   // 交互に並んだ複製を纏める位置。aboveTop(元の最上段の直上) | top(コンプの先頭) | never

// 標準の複製を走らせ、レイヤーが増えたときだけ式と並びと選択を直す
function duplicateAndFix() {
    var comp = app.project.activeItem;
    var isComp = comp instanceof CompItem;
    var before = {};
    if (isComp) {
        for (var i = 1; i <= comp.numLayers; i++) before[comp.layer(i).id] = true;
    }

    app.executeCommand(2080); // 編集 > 複製
    if (!isComp) return;

    app.beginUndoGroup("複製の後処理");
    try {
        var added = [];
        for (var j = 1; j <= comp.numLayers; j++) {
            if (!before[comp.layer(j).id]) added.push(comp.layer(j));
        }
        if (added.length === 0) {
            app.endUndoGroup();
            return;
        }

        var addedIds = {};
        for (var a = 0; a < added.length; a++) addedIds[added[a].id] = true;
        var pairs = [];
        for (var b = 0; b < added.length; b++) {
            var dup = added[b];
            var src = dup.index < comp.numLayers ? comp.layer(dup.index + 1) : null; // 複製は必ず元の直上にできる
            if (src && !addedIds[src.id]) pairs.push([src, dup]);
        }

        if (REPOINT_EXPRESSIONS) repointExpressions(comp, added, pairs);
        stackDuplicates(added, pairs);
        for (var k = 1; k <= comp.numLayers; k++) comp.layer(k).selected = false;
        for (var m = 0; m < added.length; m++) added[m].selected = true;
    } catch (err) {
        alert("行" + err.line + " : " + err.message);
    }
    app.endUndoGroup();
}

// 交互に並んだ複製を、元の並び順を保ったまま1つの塊に寄せる
function stackDuplicates(added, pairs) {
    if (STACK_DUPLICATES === "never") return;
    if (STACK_DUPLICATES === "top") {
        for (var i = added.length - 1; i >= 0; i--) added[i].moveToBeginning();
        return;
    }
    var anchor = null;
    for (var j = 0; j < pairs.length; j++) {
        if (!anchor || pairs[j][0].index < anchor.index) anchor = pairs[j][0];
    }
    if (!anchor) return;
    for (var k = 0; k < added.length; k++) added[k].moveBefore(anchor);
}

// 必要なら複製を改名してから、複製側の式を複製元から張り替える
function repointExpressions(comp, added, pairs) {
    renameCollisions(comp, pairs, collectCode(added));

    var nameCount = {};
    for (var c = 1; c <= comp.numLayers; c++) {
        var key = "n" + comp.layer(c).name;
        nameCount[key] = nameCount[key] ? nameCount[key] + 1 : 1;
    }
    var map = [];
    for (var d = 0; d < pairs.length; d++) {
        if (nameCount["n" + pairs[d][0].name] === 1) map.push([pairs[d][0].name, pairs[d][1].name]);
    }
    if (map.length === 0) return;

    for (var e = 0; e < added.length; e++) {
        if (added[e].locked) continue;
        eachExpression(added[e], function (p) {
            var rewritten = rewriteCode(p.expression, map);
            if (rewritten !== p.expression) p.expression = rewritten;
        });
    }
}

// AEが改名しなかった複製に、式から参照されている名前なら番号を振る
function renameCollisions(comp, pairs, code) {
    if (RENAME_SAME_NAME === "never") return;
    for (var i = 0; i < pairs.length; i++) {
        var src = pairs[i][0], dup = pairs[i][1];
        if (dup.name !== src.name) continue;
        if (RENAME_SAME_NAME !== "always" && !isReferenced(code, src.name)) continue;
        dup.name = nextFreeName(comp, src.name);
    }
}

// その名前が layer("名前") として式に出てくるか
function isReferenced(code, name) {
    return code.indexOf('layer("' + name + '")') !== -1 || code.indexOf("layer('" + name + "')") !== -1;
}

// AEと同じ流儀で末尾の番号を繰り上げた、空いている名前を返す
function nextFreeName(comp, base) {
    var m = base.match(/^(.*?)(\d+)$/);
    var stem = m ? m[1] : base + " ";
    var n = m ? parseInt(m[2], 10) + 1 : 2;
    while (nameExists(comp, stem + n)) n++;
    return stem + n;
}

// 同名のレイヤーがコンプにあるか
function nameExists(comp, name) {
    for (var i = 1; i <= comp.numLayers; i++) {
        if (comp.layer(i).name === name) return true;
    }
    return false;
}

// 複製されたレイヤーの式をすべて連結して返す
function collectCode(added) {
    var out = [];
    for (var i = 0; i < added.length; i++) {
        eachExpression(added[i], function (p) { out.push(p.expression); });
    }
    return out.join("\n");
}

// プロパティツリーを再帰で辿り、式を持つプロパティごとに fn を呼ぶ
function eachExpression(group, fn) {
    for (var i = 1; i <= group.numProperties; i++) {
        var p = group.property(i);
        if (p.propertyType === PropertyType.PROPERTY) {
            if (p.canSetExpression && p.expression !== "") fn(p);
        } else {
            eachExpression(p, fn);
        }
    }
}

// layer("名前") 形式の参照だけを新しい名前に差し替える
function rewriteCode(code, map) {
    for (var i = 0; i < map.length; i++) {
        var to = 'layer("' + map[i][1] + '")';
        code = code.split('layer("' + map[i][0] + '")').join(to);
        code = code.split("layer('" + map[i][0] + "')").join(to);
    }
    return code;
}

duplicateAndFix();
