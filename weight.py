import numpy as np
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d import Axes3D

# 1. 准备数据：使用 logspace 在 1 到 10,000 之间取 100 个采样点
# 这样可以确保在 1-10, 10-100 等每个量级内都有足够的细节
nc_vals = np.logspace(0, 4, 100) 
ne_vals = np.logspace(0, 4, 100)
NC, NE = np.meshgrid(nc_vals, ne_vals)

# 总日志数 n
N = NC + NE

# 2. 计算算法核心部分
# 加权置信度 = (nc*0.6 + ne*1.0) / (nc+ne)
confidence = (NC * 0.6 + NE * 1.0) / N
# 数量增益因子 = 1 + 0.1 * lg(n)
volume_factor = 1 + 0.1 * np.log10(N)

# 最终综合乘数 Z
Z = confidence * volume_factor

# 3. 绘制 3D 图表
fig = plt.figure(figsize=(12, 8))
ax = fig.add_subplot(111, projection='3d')

# 注意：为了在视觉上均匀展示，我们将坐标轴取 log10 处理
surf = ax.plot_surface(np.log10(NC), np.log10(NE), Z, cmap='viridis', edgecolor='none', alpha=0.9)

# 4. 设置坐标轴标签和刻度
ax.set_title('3D Multiplier surface (logarithmic quantity 1-10000)', fontsize=15)
ax.set_xlabel('try ($n_c$)', fontsize=10)
ax.set_ylabel('succeed ($n_e$)', fontsize=10)
ax.set_zlabel('Comprehensive multiplier', fontsize=10)

# 将刻度还原为原始数值显示
ticks = [0, 1, 2, 3, 4]
tick_labels = ['1', '10', '100', '1000', '10000']
ax.set_xticks(ticks)
ax.set_xticklabels(tick_labels)
ax.set_yticks(ticks)
ax.set_yticklabels(tick_labels)

# 添加颜色条
fig.colorbar(surf, shrink=0.5, aspect=10)

# 调整观察视角
ax.view_init(elev=30, azim=225)

plt.show()