export const splitOutputSuffix = (suffix: string) => {
    return suffix.split(",").map((suffix) => suffix.trim()).filter((suffix) => suffix !== "");
}

/**
 * 根据参数切分图片 并保存到指定目录，当给定suffix时，会在输出的文件名后添加后缀（文件名后，拓展名前）
 * @param srcPath 图片路径，可能是图片文件列表，也可能是文件夹路径，如果是文件夹，则以当前文件夹为根目录，在输出目录下创建对应的子目录
 * @param outputDir 输出目录
 * @param suffix 输出文件名后缀，多个后缀用逗号隔开
 * @param splitRowNum 切分行数
 * @param splitColNum 切分列数
 */
export const splitImageAndSave = async (srcPath: string[],
    outputDir: string,
    suffix: string,
    splitRowNum: number,
    splitColNum: number): Promise<string[]> => {
    // 每个文件按这个后缀列表切分，换文件后重新开始使用第一个后缀，同一个文件切分的，依次循环使用后缀列表
    const suffixList = splitOutputSuffix(suffix);

    const { savedFiles } = await window.api.splitImages({
        srcPaths: srcPath,
        outputDir,
        suffixList,
        splitRowNum,
        splitColNum,
    });
    return savedFiles;
}