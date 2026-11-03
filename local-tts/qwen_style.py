"""Natural speaking pace; never post-process the generated audio speed."""
VOICE_REVISION = 5
GENERATION_OPTIONS = {'do_sample': True, 'temperature': 0.65, 'top_p': 1.0, 'top_k': 50, 'subtalker_dosample': True, 'subtalker_temperature': 0.65, 'subtalker_top_p': 1.0}
INSTRUCTION = '使用标准普通话，以严肃、正式、克制的系统助手口吻播报。保持所选说话人的音色、音高基准和口音稳定。语速适中，吐字清晰，句间停顿简短。所有内容保持中性通知语气，不聊天、不撒娇、不用气声，不随文本改变角色和情绪。'

def pace(rate):
    return 'slow' if rate < 1 else 'fastest' if rate >= 1.5 else 'faster' if rate >= 1.3 else 'fast' if rate > 1 else 'normal'

def instruction(rate):
    direction = {
        'slow': '语速稍慢，从容清晰，保持词语连贯，不要逐字拖长。',
        'normal': '语速适中，',
        'fast': '语速稍快，表达紧凑利落，保持吐字清晰，不吞字，不省略内容。',
        'faster': '使用较快的系统播报语速，比稍快再快一档。词语衔接紧凑，缩短不必要的停顿，句间保留短暂停顿。不要拖长尾音，保持吐字清晰，不吞字，不省略内容。',
        'fastest': '使用更快的系统播报语速，比较快档再快一档。连续而利落地播报，词间不刻意停顿，句间只作必要的短暂停顿。保持清晰准确的发音，数字和专业术语完整读出，不吞字、不漏字、不拖长尾音。',
    }[pace(rate)]
    return INSTRUCTION.replace('语速适中，', direction)
